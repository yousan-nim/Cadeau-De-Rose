use std::process::ExitCode;

use cadeau_admin_api::{app, config::Config};
use tokio::net::TcpListener;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> ExitCode {
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| "cadeau_admin_api=info".into()),
        )
        .init();

    let config = match Config::from_env() {
        Ok(config) => config,
        Err(error) => {
            eprintln!("Configuration error: {error}");
            return ExitCode::FAILURE;
        }
    };
    let bind_address = config.bind_address;
    let application = match app(config) {
        Ok(application) => application,
        Err(error) => {
            eprintln!("Application error: {error}");
            return ExitCode::FAILURE;
        }
    };
    let listener = match TcpListener::bind(bind_address).await {
        Ok(listener) => listener,
        Err(error) => {
            eprintln!("Unable to bind {bind_address}: {error}");
            return ExitCode::FAILURE;
        }
    };

    tracing::info!(%bind_address, "admin API listening");
    if let Err(error) = axum::serve(listener, application).await {
        tracing::error!(%error, "admin API stopped");
        return ExitCode::FAILURE;
    }

    ExitCode::SUCCESS
}
