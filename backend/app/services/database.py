from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import QueuePool
from typing import Generator, Optional
from contextlib import contextmanager
import logging

from ..config import settings

logger = logging.getLogger(__name__)

class DatabaseManager:
    """
    Quản lý kết nối database cho hệ thống phân tán
    """
    
    def __init__(self):
        self.engines = {}
        self.sessions = {}
        self._initialize_engines()
    
    def _initialize_engines(self):
        """Khởi tạo engines cho tất cả các site"""
        for site_name, conn_str in [
            ("GLOBAL", settings.GLOBAL_DB_CONN),
            ("SITE1", settings.SITE1_DB_CONN),
            ("SITE2", settings.SITE2_DB_CONN)
        ]:
            try:
                engine = create_engine(
                    conn_str,
                    poolclass=QueuePool,
                    pool_size=5,
                    max_overflow=10,
                    pool_pre_ping=True,
                    echo=settings.DEBUG
                )
                self.engines[site_name] = engine
                self.sessions[site_name] = sessionmaker(bind=engine)
                logger.info(f"Connected to {site_name}_DB successfully")
            except Exception as e:
                logger.warning(f"Could not connect to {site_name}_DB: {e}")
                self.engines[site_name] = None
                self.sessions[site_name] = None
    
    def get_engine(self, site: str = "SITE1"):
        """Get engine cho site cụ thể"""
        return self.engines.get(site)
    
    def get_session(self, site: str = "SITE1") -> Optional[Session]:
        """Get session factory cho site cụ thể"""
        return self.sessions.get(site)
    
    @contextmanager
    def get_db_session(self, site: str = "SITE1") -> Generator[Session, None, None]:
        """
        Context manager để quản lý session tự động đóng
        """
        session_factory = self.get_session(site)
        if session_factory is None:
            yield None
            return
            
        session = session_factory()
        try:
            yield session
            session.commit()
        except Exception as e:
            session.rollback()
            logger.error(f"Session error: {e}")
            raise
        finally:
            session.close()
    
    def execute_raw_query(self, site: str, query: str, params: dict = None):
        """Execute raw SQL query"""
        engine = self.get_engine(site)
        if engine is None:
            return []
        
        with engine.connect() as conn:
            result = conn.execute(text(query), params or {})
            if result.returns_rows:
                return [dict(row._mapping) for row in result]
            return []
    
    def determine_site_from_student(self, ma_sv: str) -> str:
        """
        Xác định site từ mã sinh viên
        SV001xxx -> SITE1 (Ngọc Trục)
        SV002xxx -> SITE2 (Cầu Giấy)
        """
        if ma_sv.startswith("SV001"):
            return "SITE1"
        elif ma_sv.startswith("SV002"):
            return "SITE2"
        return "SITE1"  # Default
    
    def close_all(self):
        """Đóng tất cả kết nối"""
        for engine in self.engines.values():
            if engine:
                engine.dispose()

# Global instance
db_manager = DatabaseManager()
