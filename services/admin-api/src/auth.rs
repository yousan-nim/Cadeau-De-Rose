use axum::http::{HeaderMap, StatusCode, header};
use axum_extra::extract::{
    CookieJar,
    cookie::{Cookie, SameSite},
};
use time::Duration;

use crate::{AppState, error::ApiError, models::StaffProfile};

const ACCESS_COOKIE: &str = "cdr_admin_access";
const REFRESH_COOKIE: &str = "cdr_admin_refresh";

#[derive(Clone, Debug)]
pub struct StaffSession {
    pub access_token: String,
    pub profile: StaffProfile,
}

pub fn require_origin(headers: &HeaderMap, state: &AppState) -> Result<(), ApiError> {
    let matches = headers
        .get(header::ORIGIN)
        .and_then(|value| value.to_str().ok())
        .is_some_and(|origin| origin == state.config.web_origin);
    if matches {
        Ok(())
    } else {
        Err(ApiError::forbidden("ไม่อนุญาตให้ส่งคำขอจากเว็บไซต์นี้"))
    }
}

pub fn can_manage_products(profile: &StaffProfile) -> bool {
    matches!(profile.role.as_str(), "owner" | "admin")
}

pub async fn require_staff(
    jar: CookieJar,
    state: &AppState,
) -> Result<(CookieJar, StaffSession), ApiError> {
    if let Some(access) = jar
        .get(ACCESS_COOKIE)
        .map(|cookie| cookie.value().to_owned())
        && let Ok(session) = session_for_access_token(&access, state).await
    {
        return Ok((jar, session));
    }

    let refresh = jar
        .get(REFRESH_COOKIE)
        .map(|cookie| cookie.value().to_owned())
        .ok_or_else(ApiError::unauthenticated)?;
    let tokens = state
        .supabase
        .refresh(&refresh)
        .await
        .map_err(|_| ApiError::unauthenticated())?;
    let session = session_for_access_token(&tokens.access_token, state).await?;
    let jar = set_session_cookies(jar, &tokens, state.config.secure_cookies);
    Ok((jar, session))
}

pub async fn session_for_access_token(
    access_token: &str,
    state: &AppState,
) -> Result<StaffSession, ApiError> {
    let user = state
        .supabase
        .user(access_token)
        .await
        .map_err(|_| ApiError::unauthenticated())?;
    let profile = state
        .supabase
        .staff_profile(access_token, &user.id)
        .await
        .map_err(|_| ApiError::internal())?
        .filter(|profile| profile.status == "active")
        .ok_or_else(|| ApiError::forbidden("บัญชีนี้ไม่มีสิทธิ์เข้าหลังบ้าน"))?;

    Ok(StaffSession {
        access_token: access_token.to_owned(),
        profile,
    })
}

pub fn set_session_cookies(
    jar: CookieJar,
    tokens: &crate::models::AuthTokens,
    secure: bool,
) -> CookieJar {
    let access_age = Duration::seconds(tokens.expires_in.max(60));
    let refresh_age = Duration::days(30);
    jar.add(build_cookie(
        ACCESS_COOKIE,
        tokens.access_token.clone(),
        access_age,
        secure,
    ))
    .add(build_cookie(
        REFRESH_COOKIE,
        tokens.refresh_token.clone(),
        refresh_age,
        secure,
    ))
}

pub fn clear_session_cookies(jar: CookieJar, secure: bool) -> CookieJar {
    jar.remove(build_cookie(
        ACCESS_COOKIE,
        String::new(),
        Duration::seconds(0),
        secure,
    ))
    .remove(build_cookie(
        REFRESH_COOKIE,
        String::new(),
        Duration::seconds(0),
        secure,
    ))
}

fn build_cookie(
    name: &'static str,
    value: String,
    max_age: Duration,
    secure: bool,
) -> Cookie<'static> {
    Cookie::build((name, value))
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(secure)
        .path("/")
        .max_age(max_age)
        .build()
}

pub fn map_auth_error(status: StatusCode) -> ApiError {
    if matches!(status, StatusCode::BAD_REQUEST | StatusCode::UNAUTHORIZED) {
        ApiError::new(
            StatusCode::UNAUTHORIZED,
            "UNAUTHENTICATED",
            "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
        )
    } else {
        ApiError::internal()
    }
}
