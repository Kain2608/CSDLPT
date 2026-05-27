from .database import db_manager
import logging

logger = logging.getLogger(__name__)

class DeadlockService:
    """
    Service mô phỏng và xử lý Deadlock trong hệ thống phân tán
    """
    
    def simulate_deadlock_scenario(self, site: str = "SITE1") -> dict:
        """
        Gọi Stored Procedure sp_MoPhong_DeadLock trong database để tạo ra lỗi deadlock
        """
        engine = db_manager.get_engine(site)
        if not engine:
            return {"success": False, "message": f"Không thể kết nối đến cơ sở dữ liệu {site}"}
            
        try:
            conn = engine.raw_connection()
            try:
                cursor = conn.cursor()
                
                # Gọi stored procedure sp_MoPhong_DeadLock
                sql = """
                    DECLARE @res1 INT;
                    DECLARE @res2 INT;
                    DECLARE @msg NVARCHAR(500);
                    EXEC sp_MoPhong_DeadLock @Session1Result = @res1 OUTPUT, @Session2Result = @res2 OUTPUT, @Message = @msg OUTPUT;
                    SELECT @res1 as Res1, @res2 as Res2, @msg as Msg;
                """
                cursor.execute(sql)
                row = cursor.fetchone()
                
                if row:
                    res1 = row[0]
                    res2 = row[1]
                    msg = row[2]
                    conn.commit()
                    return {
                        "success": True, 
                        "session1_result": res1,
                        "session2_result": res2,
                        "message": msg
                    }
                else:
                    return {"success": False, "message": "Không nhận được phản hồi từ cơ sở dữ liệu khi test deadlock"}
            finally:
                conn.close()
        except Exception as e:
            logger.error(f"Lỗi mô phỏng deadlock: {e}")
            # Nếu xảy ra deadlock thực tế, SQL Server sẽ tự ngắt 1 session với Error 1205.
            # Chúng ta bắt lỗi này và trả về thông tin cho frontend
            err_str = str(e)
            if "1205" in err_str or "deadlock" in err_str.lower():
                return {
                    "success": False,
                    "is_deadlock": True,
                    "message": "Hệ thống phát hiện Deadlock! SQL Server đã hủy (Rollback) Transaction để giải phóng tài nguyên.",
                    "detail": err_str
                }
            return {"success": False, "message": f"Lỗi hệ thống CSDL: {err_str}"}

# Global instance
deadlock_service = DeadlockService()
