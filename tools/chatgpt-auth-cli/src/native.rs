#![cfg(feature = "native-main")]
#![allow(dead_code)]

use napi::{Error, Result};
use napi_derive::napi;
use std::{
    collections::HashMap,
    path::PathBuf,
    sync::{Mutex, OnceLock},
};
use tokio::sync::watch;

mod storage_root;
mod chatgpt {
    include!(concat!(env!("OUT_DIR"), "/chatgpt/mod.rs"));
}
use chatgpt::{
    credential::ChatGptCredentialMutationState,
    plan::sudari_approval::{generate, now_ms, Approval},
    storage::ChatGptStorage,
};
#[cfg(all(feature = "synthetic-qa", not(windows)))]
use qa::FixtureProtector as Protector;
#[cfg(not(all(feature = "synthetic-qa", not(windows))))]
use chatgpt::storage::DpapiProtector as Protector;

struct Use {
    expiry: u64,
    cancel: watch::Sender<bool>,
}

fn approvals() -> &'static Mutex<HashMap<String, Use>> {
    static USES: OnceLock<Mutex<HashMap<String, Use>>> = OnceLock::new();
    USES.get_or_init(Mutex::default)
}

fn rejected() -> Error {
    Error::from_reason("approvalRejected")
}

#[napi]
pub fn is_synthetic() -> bool {
    cfg!(feature = "synthetic-qa")
}

#[napi]
pub fn cancel_approved(request_id: String) {
    if let Some(entry) = approvals().lock().ok().and_then(|uses| {
        uses.get(&request_id).map(|entry| entry.cancel.clone())
    }) {
        entry.send_replace(true);
    }
}

// The synchronous portion consumes the request before returning to Main's event loop.
#[napi]
pub fn generate_approved<'env>(
    env: &'env napi::Env,
    root: String,
    serialized: String,
    generation: f64,
    model: String,
) -> Result<napi::bindgen_prelude::PromiseRaw<'env, String>> {
    if serialized.len() > 400_000 || !generation.is_finite()
        || generation.fract() != 0.0 || !(0.0..=9_007_199_254_740_991.0).contains(&generation)
    {
        return Err(rejected());
    }
    let approval: Approval = serde_json::from_str(&serialized).map_err(|_| rejected())?;
    let now = now_ms();
    let root = PathBuf::from(root);
    if !root.is_absolute() || uuid::Uuid::parse_str(&approval.request_id).is_err()
        || approval.expires_at_ms <= now || approval.expires_at_ms - now > 120_000
        || approval.generation != generation as u64 || approval.model != model
    {
        return Err(rejected());
    }
    let (cancel, mut cancelled) = watch::channel(false);
    {
        let mut uses = approvals().lock().map_err(|_| rejected())?;
        uses.retain(|_, entry| entry.expiry > now || entry.cancel.receiver_count() > 0);
        if uses.len() >= 4096 || uses.contains_key(&approval.request_id) {
            return Err(rejected());
        }
        uses.insert(approval.request_id.clone(), Use { expiry: approval.expires_at_ms, cancel });
    }
    env.spawn_future(async move {
        storage_root::validate_root(&root).map_err(Error::from_reason)?;
        let storage = ChatGptStorage::new(&root, Protector);
        let state = ChatGptCredentialMutationState::default();
        #[cfg(feature = "synthetic-qa")]
        let transport = chatgpt::plan::sudari_approval::SyntheticTransport;
        #[cfg(not(feature = "synthetic-qa"))]
        let transport = chatgpt::plan::ReqwestPlanTransport::new()
            .map_err(|_| Error::from_reason("temporaryFailure"))?;
        let signal = cancelled.clone();
        tokio::select! {
            biased;
            _ = cancelled.wait_for(|value| *value) => Err(Error::from_reason("cancelled")),
            result = generate(&storage, &transport, &state, approval, generation as u64, &model, || *signal.borrow()) => {
                result.map_err(|error| {
                    let code = serde_json::to_value(error.code).ok();
                    Error::from_reason(code.as_ref().and_then(|code| code.as_str()).unwrap_or("temporaryFailure"))
                })
            }
        }
    })
}

#[cfg(feature = "synthetic-qa")]
mod qa {
    use super::*;
    use chatgpt::model::{CredentialRecord, IssuedClientId, RegistrationRecord, SecretToken, DIRECT_PLAN_SCOPE};

    #[cfg(not(windows))]
    pub(super) struct FixtureProtector;

    #[cfg(not(windows))]
    impl chatgpt::storage::ByteProtector for FixtureProtector {
        fn protect(&self, data: &[u8]) -> std::result::Result<Vec<u8>, chatgpt::storage::StorageError> {
            Ok(data.to_vec())
        }
        fn unprotect(&self, data: &[u8]) -> std::result::Result<Vec<u8>, chatgpt::storage::StorageError> {
            Ok(data.to_vec())
        }
    }

    // QA builds cannot transmit externally. Fixtures are created only in a new temp directory.
    #[napi]
    pub fn seed_synthetic(root: String, subject: String) -> Result<String> {
        let root = PathBuf::from(root);
        if !root.is_absolute() || !root.starts_with(std::env::temp_dir()) || root.exists() {
            return Err(rejected());
        }
        std::fs::create_dir(&root).map_err(|_| rejected())?;
        let storage = ChatGptStorage::new(&root, Protector);
        let registration = RegistrationRecord {
            issued_client_id: IssuedClientId::parse("oaiapp_sudari_qa").map_err(|_| rejected())?,
            issuer: "https://fixture.invalid".into(),
            subject,
            email: None,
            display_name: None,
            plan_usage_notice_acknowledged: true,
        };
        storage.save_registration(&registration).map_err(|_| rejected())?;
        storage.save_credential(&CredentialRecord {
            access_token: SecretToken::new("sudari-fixture-token"),
            refresh_token: None,
            id_token: SecretToken::new("sudari-fixture-identity"),
            token_type: "Bearer".into(),
            expires_in: 3600,
            earliest_refresh_at: None,
            granted_scopes: vec![DIRECT_PLAN_SCOPE.into(), "resource.invoke".into()],
            saved_at: now_ms() / 1000,
        }).map_err(|_| rejected())?;
        Ok(registration.account_id())
    }

    #[napi]
    pub fn synthetic_dispatch_count() -> u32 {
        chatgpt::plan::sudari_approval::SYNTHETIC_DISPATCHES.load(std::sync::atomic::Ordering::SeqCst)
    }
}
