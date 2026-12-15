
pub(crate) struct SyntheticTransport;

pub(crate) static SYNTHETIC_DISPATCHES: std::sync::atomic::AtomicU32 =
    std::sync::atomic::AtomicU32::new(0);

impl PlanTransport for SyntheticTransport {
    async fn send(&self, request: ApiRequest) -> Result<ApiResponse, InternalError> {
        if request.url != RESPONSES_URL || request.method != ApiMethod::Post
            || request.bearer.as_deref() != Some("sudari-fixture-token")
            || !matches!(request.body, RequestBody::ApprovedJson(_))
        {
            return Err(InternalError::INVALID_RESPONSE);
        }
        SYNTHETIC_DISPATCHES.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
        tokio::time::sleep(std::time::Duration::from_millis(500)).await;
        Ok(ApiResponse {
            status: 200, request_id: None,
            body: concat!(
                "data: {\"type\":\"response.output_text.delta\",\"delta\":\"수다리 합성 작성 결과\"}\n\n",
                "data: {\"type\":\"response.completed\",\"response\":{\"status\":\"completed\"}}\n\n",
            ).as_bytes().to_vec(),
        })
    }
}
