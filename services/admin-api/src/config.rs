use std::{env, net::SocketAddr};

#[derive(Clone, Debug)]
pub struct Config {
    pub bind_address: SocketAddr,
    pub web_origin: String,
    pub web_url: String,
    pub supabase_url: String,
    pub supabase_publishable_key: String,
    pub secure_cookies: bool,
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        let bind_address = env::var("ADMIN_API_BIND")
            .unwrap_or_else(|_| "127.0.0.1:4001".to_owned())
            .parse()
            .map_err(|_| "ADMIN_API_BIND must be a valid socket address".to_owned())?;
        let web_origin =
            env::var("ADMIN_WEB_ORIGIN").unwrap_or_else(|_| "http://localhost:4000".to_owned());
        let web_url = env::var("ADMIN_WEB_URL").unwrap_or_else(|_| web_origin.clone());
        let supabase_url = required_env("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL")?;
        let supabase_publishable_key = required_env(
            "SUPABASE_PUBLISHABLE_KEY",
            "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
        )?;
        let secure_cookies = env::var("ADMIN_COOKIE_SECURE")
            .map(|value| value.eq_ignore_ascii_case("true"))
            .unwrap_or(false);

        Ok(Self {
            bind_address,
            web_origin,
            web_url,
            supabase_url: supabase_url.trim_end_matches('/').to_owned(),
            supabase_publishable_key,
            secure_cookies,
        })
    }
}

fn required_env(primary: &str, fallback: &str) -> Result<String, String> {
    env::var(primary)
        .or_else(|_| env::var(fallback))
        .map_err(|_| format!("Missing {primary} or {fallback}"))
}
