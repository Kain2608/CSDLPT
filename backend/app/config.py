import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    """Application settings"""
    APP_NAME: str = "Distributed Registration System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # Database Configuration - SQL Server
    DB_SERVER: str = os.getenv("DB_SERVER", "localhost")
    DB_DRIVER: str = os.getenv("DB_DRIVER", "ODBC Driver 17 for SQL Server")
    
    # SQL Server Authentication credentials
    DB_USER: str = os.getenv("DB_USER", "sa")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "ComplexPass123!")
    
    # Connection strings - Distributed Mode
    @property
    def GLOBAL_DB_CONN(self) -> str:
        return (
            f"mssql+pyodbc://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_SERVER}/QLDT_HADONG"
            f"?driver={self.DB_DRIVER.replace(' ', '+')}"
        )
    
    @property
    def SITE1_DB_CONN(self) -> str:
        return (
            f"mssql+pyodbc://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_SERVER}/QLDT_NGOCTRUC"
            f"?driver={self.DB_DRIVER.replace(' ', '+')}"
        )
        
    @property
    def SITE2_DB_CONN(self) -> str:
        return (
            f"mssql+pyodbc://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_SERVER}/QLDT_CAUGIAY"
            f"?driver={self.DB_DRIVER.replace(' ', '+')}"
        )
    
    # Default site
    DEFAULT_SITE: str = "GLOBAL"
    
    # Retry settings for deadlock handling
    MAX_DEADLOCK_RETRIES: int = 3
    DEADLOCK_RETRY_DELAY: float = 0.1
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
