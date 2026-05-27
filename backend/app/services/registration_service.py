from sqlalchemy import text
from .database import db_manager
import logging

logger = logging.getLogger(__name__)

class RegistrationService:
    """
    Service xử lý đăng ký học phần với các cơ chế Transaction & Lock của database phân tán
    """
    
    def register_course(self, ma_sv: str, ma_lhp: str) -> dict:
        """
        Đăng ký lớp học phần cho sinh viên
        Sử dụng Stored Procedure sp_DangKyHocPhan để tận dụng UPDLOCK và Transaction ở database
        """
        site = db_manager.determine_site_from_student(ma_sv)
        engine = db_manager.get_engine(site)
        
        if not engine:
            return {"success": False, "message": f"Không thể kết nối đến cơ sở dữ liệu {site}"}
            
        try:
            # Sử dụng raw connection của pyodbc để lấy output parameters từ Stored Procedure
            conn = engine.raw_connection()
            try:
                cursor = conn.cursor()
                
                # Gọi stored procedure sp_DangKyHocPhan trong SQL Server
                sql = """
                    DECLARE @ret INT;
                    DECLARE @msg NVARCHAR(200);
                    EXEC sp_DangKyHocPhan @MaSV = ?, @MaLHP = ?, @KetQua = @ret OUTPUT, @ThongBao = @msg OUTPUT;
                    SELECT @ret as KetQua, @msg as ThongBao;
                """
                cursor.execute(sql, (ma_sv, ma_lhp))
                row = cursor.fetchone()
                
                if row:
                    success = bool(row[0])
                    message = row[1]
                    # Commit transaction nếu thành công
                    conn.commit()
                    return {"success": success, "message": message}
                else:
                    return {"success": False, "message": "Không nhận được phản hồi từ cơ sở dữ liệu"}
            finally:
                conn.close()
        except Exception as e:
            logger.error(f"Lỗi đăng ký học phần: {e}")
            return {"success": False, "message": f"Lỗi hệ thống CSDL: {str(e)}"}

    def unregister_course(self, ma_sv: str, ma_lhp: str) -> dict:
        """
        Hủy đăng ký lớp học phần cho sinh viên
        """
        site = db_manager.determine_site_from_student(ma_sv)
        engine = db_manager.get_engine(site)
        
        if not engine:
            return {"success": False, "message": f"Không thể kết nối đến cơ sở dữ liệu {site}"}
            
        try:
            # Thực hiện trong một transaction
            with engine.begin() as conn:
                # 1. Kiểm tra xem đã đăng ký chưa
                check_query = text("SELECT COUNT(*) FROM DangKy WHERE MaSV = :ma_sv AND MaLHP = :ma_lhp")
                result = conn.execute(check_query, {"ma_sv": ma_sv, "ma_lhp": ma_lhp})
                count = result.scalar()
                
                if count == 0:
                    return {"success": False, "message": "Sinh viên chưa đăng ký lớp học phần này"}
                
                # 2. Xóa dòng đăng ký
                delete_query = text("DELETE FROM DangKy WHERE MaSV = :ma_sv AND MaLHP = :ma_lhp")
                conn.execute(delete_query, {"ma_sv": ma_sv, "ma_lhp": ma_lhp})
                
                # 3. Giảm sĩ số hiện tại của lớp học phần
                update_query = text("EXEC sp_CapNhatSiSo @MaLHP = :ma_lhp, @Loai = 'REMOVE'")
                conn.execute(update_query, {"ma_lhp": ma_lhp})
                
            return {"success": True, "message": "Hủy đăng ký học phần thành công"}
        except Exception as e:
            logger.error(f"Lỗi hủy đăng ký học phần: {e}")
            return {"success": False, "message": f"Lỗi hệ thống CSDL: {str(e)}"}

    def batch_register(self, registrations: list, site: str = "SITE1") -> list:
        """
        Đăng ký học phần đồng loạt để mô phỏng Concurrency (Test Sĩ số tối đa)
        registrations: danh sách các tuple (ma_sv, ma_lhp)
        """
        results = []
        for ma_sv, ma_lhp in registrations:
            res = self.register_course(ma_sv, ma_lhp)
            results.append({
                "ma_sv": ma_sv,
                "ma_lhp": ma_lhp,
                "success": res["success"],
                "message": res["message"]
            })
        return results

# Global instance
registration_service = RegistrationService()
