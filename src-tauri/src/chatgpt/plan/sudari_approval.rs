use super::*;
use serde::Deserialize;
use sha2::{Digest, Sha256};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Approval {
    pub(crate) request_id: String,
    account_id: String,
    pub(crate) generation: u64,
    pub(crate) model: String,
    method: String,
    url: String,
    body: String,
    body_sha256: String,
    pub(crate) expires_at_ms: u64,
}

struct Current<'a> {
    account_id: &'a str,
    generation: u64,
    model: &'a str,
    token: &'a str,
    now_ms: u64,
    cancelled: bool,
}

fn validate(approval: &Approval, current: &Current<'_>) -> Result<(), &'static str> {
    if current.cancelled
        || approval.expires_at_ms <= current.now_ms
        || approval.expires_at_ms - current.now_ms > 120_000
        || approval.account_id != current.account_id
        || approval.generation != current.generation
        || approval.model != current.model
        || uuid::Uuid::parse_str(&approval.request_id).is_err()
        || approval.method != "POST"
        || approval.url != RESPONSES_URL
        || current.token.is_empty()
        || format!("{:x}", Sha256::digest(approval.body.as_bytes())) != approval.body_sha256
    {
        return Err("approval mismatch");
    }
    let body: serde_json::Value =
        serde_json::from_str(&approval.body).map_err(|_| "bad body")?;
    let prompt = body["input"][0]["content"].as_str().ok_or("bad body")?;
    if prompt.trim().is_empty() || prompt.len() > 65_536 || body != json!({
        "model": current.model,
        "input": [{"role": "user", "content": prompt}],
        "store": false,
        "stream": true
    }) {
        return Err("bad body");
    }

    Ok(())
}

fn request(approval: Approval, current: Current<'_>) -> Result<ApiRequest, &'static str> {
    validate(&approval, &current)?;
    Ok(ApiRequest {
        method: ApiMethod::Post,
        url: approval.url,
        bearer: Some(current.token.to_owned()),
        body: RequestBody::ApprovedJson(approval.body),
    })
}

pub(crate) fn now_ms() -> u64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)
        .map_or(u64::MAX, |d| d.as_millis() as u64)
}

pub(crate) async fn generate<S: ChatGptCredentialStorage, T: PlanTransport>(
    storage: &S,
    transport: &T,
    state: &ChatGptCredentialMutationState,
    approval: Approval,
    generation: u64,
    model: &str,
    cancelled: impl Fn() -> bool,
) -> Result<String, ChatGptPlanErrorDto> {
    let invalid = || InternalError::INVALID_RESPONSE.dto();
    let account = || storage.load_registration().map_err(|_| ChatGptPlanErrorDto::storage())?
        .map(|r| r.account_id()).ok_or_else(|| InternalError::bare(InternalErrorKind::NotConnected).dto());
    if account()? != approval.account_id || cancelled() || approval.expires_at_ms <= now_ms() {
        return Err(invalid());
    }
    // Validate the approved request before credential refresh can make any network request.
    let preflight = Current { account_id: &approval.account_id, generation, model,
        token: "preflight", now_ms: now_ms(), cancelled: cancelled() };
    validate(&approval, &preflight).map_err(|_| invalid())?;
    let credential = storage.load_credential().map_err(|_| ChatGptPlanErrorDto::storage())?
        .ok_or_else(|| InternalError::bare(InternalErrorKind::NotConnected).dto())?;
    let may_invoke = |record:&CredentialRecord| record.plan_usage_enabled()
        && record.granted_scopes.iter().any(|scope| scope == "resource.invoke");
    if !may_invoke(&credential) {
        return Err(InternalError::bare(InternalErrorKind::Permission).dto());
    }
    let token = valid_access_token(storage, transport, state, now_ms() / 1000)
        .await.map_err(|error| error.dto())?;
    let id = account()?;
    let credential = storage.load_credential().map_err(|_| ChatGptPlanErrorDto::storage())?
        .ok_or_else(invalid)?;
    if !may_invoke(&credential) || credential.access_token.expose() != token.expose() {
        return Err(invalid());
    }
    let current = Current { account_id: &id, generation, model, token: token.expose(),
        now_ms: now_ms(), cancelled: cancelled() };
    let response = transport.send(request(approval, current).map_err(|_| invalid())?)
        .await.map_err(|error| error.dto())?;
    if cancelled() || account()? != id {
        return Err(invalid());
    }
    if let Err(error) = ensure_success(&response) {
        if error.kind == InternalErrorKind::Reauth {
            invalidate_if_current(storage, state, &token).await.map_err(|error| error.dto())?;
        }
        return Err(error.dto());
    }
    let output = parse_response_stream(&response.body).map_err(|error| error.dto())?;
    let contains_secret = [
        Some(&token),
        credential.refresh_token.as_ref(),
        Some(&credential.id_token),
    ]
    .into_iter()
    .flatten()
    .any(|secret| output.contains(secret.expose()));
    if contains_secret || output.len() > 65_536 { return Err(invalid()); }
    Ok(output)
}

#[cfg(test)]
mod tests {
use super::*;

async fn dispatch<T: PlanTransport>(approval: &mut Option<Approval>, current: Current<'_>, transport: &T) -> Result<ApiResponse, &'static str> {
    transport.send(request(approval.take().ok_or("already consumed")?, current)?)
        .await.map_err(|_| "transport failure")
}

#[derive(Default)]
struct Fake(std::sync::Mutex<Vec<ApiRequest>>);

impl PlanTransport for Fake {
    async fn send(&self, request: ApiRequest) -> Result<ApiResponse, InternalError> {
        self.0.lock().unwrap().push(request);
        Ok(ApiResponse {status: 200, request_id: None, body: vec![]})
    }
}

fn fixture() -> (String, Current<'static>) {
    let data = std::env::var("SUDARI_APPROVAL_FIXTURE").ok()
        .map(|file| std::fs::read_to_string(file).expect("read Main approval"))
        .unwrap_or_else(|| {
            let body = r#"{"model":"fixture","input":[{"role":"user","content":"합성 응답 요청"}],"store":false,"stream":true}"#;
            json!({
                "requestId":"00000000-0000-4000-8000-000000000000",
                "accountId":"a".repeat(64),"generation":7,"model":"fixture","method":"POST",
                "url":RESPONSES_URL,"body":body,
                "bodySha256":format!("{:x}", Sha256::digest(body.as_bytes())),"expiresAtMs":121_000
            }).to_string()
        });
    let current = Current { account_id: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        generation: 7, model: "fixture", token: "synthetic-token", now_ms: 1001, cancelled: false };
    (data,current)
}

#[tokio::test]
async fn exact_main_bytes_are_sent_once() {
    let (data,current) = fixture();
    let parsed: Approval = serde_json::from_str(&data).unwrap();
    let expected = parsed.body.clone();
    let mut approval = Some(parsed);
    let transport = Fake::default();
    assert!(dispatch(&mut approval,current,&transport).await.is_ok());
    assert!(dispatch(&mut approval,fixture().1,&transport).await.is_err());
    let sent = transport.0.lock().unwrap();
    assert_eq!(sent.len(),1);
    assert_eq!(sent[0].url,RESPONSES_URL);
    assert_eq!(sent[0].method,ApiMethod::Post);
    assert_eq!(sent[0].bearer.as_deref(),Some("synthetic-token"));
    assert!(matches!(&sent[0].body,RequestBody::ApprovedJson(raw) if raw == &expected));
}

#[tokio::test]
async fn rejects_changes_expiry_cancellation_and_extra_fields_without_sending() {
    for scenario in 0..8 {
        let (data,mut current) = fixture();
        let mut parsed: Approval = serde_json::from_str(&data).unwrap();
        match scenario {
            0 => parsed.url.push_str("?changed"),
            1 => parsed.method = "GET".to_owned(),
            2 => parsed.body.push(' '),
            3 => current.generation += 1,
            4 => current.account_id = "different-account",
            5 => current.model = "different-model",
            6 => current.now_ms = parsed.expires_at_ms,
            _ => current.cancelled = true,
        }
        let transport = Fake::default();
        let mut approval = Some(parsed);
        assert!(dispatch(&mut approval,current,&transport).await.is_err());
        assert!(approval.is_none());
        assert!(transport.0.lock().unwrap().is_empty());
    }
    let mut value: serde_json::Value = serde_json::from_str(&fixture().0).unwrap();
    value["token"] = json!("unexpected");
    assert!(serde_json::from_value::<Approval>(value).is_err());
}

}
