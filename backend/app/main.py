from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import logging
from sqlalchemy import text

from .config import settings
from .services.database import db_manager
from .services.registration_service import registration_service
from .services.deadlock_service import deadlock_service
from .routes.auth import router as auth_router

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Hệ thống Đăng ký Học phần với Cơ sở Dữ liệu Phân tán"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class CoSoModel(BaseModel):
    MaCS: str
    TenCS: str
    DiaChi: Optional[str] = None
    DienThoai: Optional[str] = None
    Email: Optional[str] = None

class HocPhanModel(BaseModel):
    MaHP: str
    TenHP: str
    SoTC: int
    Khoa: Optional[str] = None
    MoTa: Optional[str] = None

class SinhVienModel(BaseModel):
    MaSV: str
    Ho: str
    Ten: str
    NgaySinh: Optional[str] = None
    GioiTinh: Optional[str] = None
    Email: Optional[str] = None
    SoDT: Optional[str] = None
    MaCS: str

class DangKyRequest(BaseModel):
    MaSV: str
    MaLHP: str

class BatchDangKyRequest(BaseModel):
    registrations: List[DangKyRequest]
    site: Optional[str] = "SITE1"

# ============================================================================
# HEALTH CHECK
# ============================================================================
@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "timestamp": datetime.now().isoformat()
    }

# ============================================================================
# CO SO ROUTES
# ============================================================================
@app.get("/api/coso", response_model=List[CoSoModel])
async def get_all_coso(site: str = Query("GLOBAL", description="Site: GLOBAL, SITE1, SITE2")):
    """Lấy danh sách tất cả cơ sở"""
    query = "SELECT ma_co_so as MaCS, ten_co_so as TenCS, dia_chi as DiaChi FROM co_so"
    # Fallback to local keys if database is mapped differently
    try:
        results = db_manager.execute_raw_query(site, query)
        return results
    except Exception:
        # Fallback to standard Column casing
        query_case = "SELECT MaCS, TenCS, DiaChi, DienThoai, Email FROM CoSo WHERE IsActive = 1"
        try:
            return db_manager.execute_raw_query(site, query_case)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# ============================================================================
# HOC PHAN ROUTES
# ============================================================================
@app.get("/api/hocphan", response_model=List[HocPhanModel])
async def get_all_hocphan(site: str = Query("GLOBAL", description="Site: GLOBAL, SITE1, SITE2")):
    """Lấy danh sách tất cả học phần"""
    query = "SELECT ma_hp as MaHP, ten_hp as TenHP, so_tin_chi as SoTC, ma_khoa as Khoa FROM hoc_phan"
    try:
        results = db_manager.execute_raw_query(site, query)
        return results
    except Exception:
        query_case = "SELECT MaHP, TenHP, SoTC, Khoa, MoTa FROM HocPhan WHERE IsActive = 1"
        try:
            return db_manager.execute_raw_query(site, query_case)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# ============================================================================
# SINH VIEN ROUTES
# ============================================================================
@app.get("/api/sinhvien", response_model=List[SinhVienModel])
async def get_sinhvien(
    site: str = Query(..., description="Site: SITE1, SITE2, GLOBAL"),
    limit: int = Query(50, description="Số lượng bản ghi")
):
    """Lấy danh sách sinh viên theo site"""
    query = f"""
        SELECT TOP {limit} ma_sv as MaSV, 
               SUBSTRING(ho_ten, 1, CHARINDEX(' ', ho_ten) - 1) as Ho,
               SUBSTRING(ho_ten, CHARINDEX(' ', ho_ten) + 1, LEN(ho_ten)) as Ten,
               ngay_sinh as NgaySinh, gioi_tinh as GioiTinh, 
               ma_sv + '@school.edu' as Email, '' as SoDT, ma_co_so as MaCS 
        FROM sinh_vien 
        WHERE da_xoa = 0
        ORDER BY ma_sv
    """
    try:
        results = db_manager.execute_raw_query(site, query)
        # Parse ho/ten if splitting failed
        for r in results:
            if not r.get("Ho") or not r.get("Ten"):
                full = r.get("Ho", "") + " " + r.get("Ten", "")
                r["Ho"] = ""
                r["Ten"] = full.strip()
        return results
    except Exception:
        query_case = f"""
            SELECT TOP {limit} MaSV, Ho, Ten, NgaySinh, GioiTinh, Email, SoDT, MaCS 
            FROM SinhVien 
            WHERE IsActive = 1
            ORDER BY MaSV
        """
        try:
            return db_manager.execute_raw_query(site, query_case)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/sinhvien/{ma_sv}")
async def get_sinhvien_by_id(ma_sv: str):
    """Lấy thông tin sinh viên theo mã"""
    site = db_manager.determine_site_from_student(ma_sv)
    query = """
        SELECT ma_sv as MaSV, ho_ten as Ten, ngay_sinh as NgaySinh, gioi_tinh as GioiTinh, ma_co_so as MaCS 
        FROM sinh_vien 
        WHERE ma_sv = :ma_sv
    """
    try:
        results = db_manager.execute_raw_query(site, query, {"ma_sv": ma_sv})
        if not results:
            raise HTTPException(status_code=404, detail="Sinh viên không tồn tại")
        
        # Add properties for compatibility
        res = results[0]
        res["Ho"] = ""
        res["Email"] = f"{ma_sv}@school.edu"
        res["SoDT"] = ""
        return res
    except Exception:
        query_case = """
            SELECT MaSV, Ho, Ten, NgaySinh, GioiTinh, Email, SoDT, MaCS 
            FROM SinhVien 
            WHERE MaSV = :ma_sv
        """
        try:
            results = db_manager.execute_raw_query(site, query_case, {"ma_sv": ma_sv})
            if not results:
                raise HTTPException(status_code=404, detail="Sinh viên không tồn tại")
            return results[0]
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

class CreateSinhVienRequest(BaseModel):
    MaSV: str
    Ho: str
    Ten: str
    NgaySinh: Optional[str] = None
    GioiTinh: Optional[str] = None
    Email: Optional[str] = None
    SoDT: Optional[str] = None
    MaCS: str

@app.post("/api/sinhvien")
async def create_sinhvien(request: CreateSinhVienRequest):
    """Thêm sinh viên mới vào cơ sở dữ liệu phân mảnh và tạo tài khoản đăng nhập"""
    import hashlib
    site = db_manager.determine_site_from_student(request.MaSV)
    
    # 1. Thêm vào bảng sinh_vien tại site tương ứng
    query = """
        INSERT INTO sinh_vien (ma_sv, ho_ten, ngay_sinh, gioi_tinh, ma_co_so, da_xoa)
        VALUES (:ma_sv, :ho_ten, :ngay_sinh, :gioi_tinh, :ma_co_so, 0)
    """
    params = {
        "ma_sv": request.MaSV,
        "ho_ten": f"{request.Ho} {request.Ten}".strip(),
        "ngay_sinh": request.NgaySinh,
        "gioi_tinh": request.GioiTinh,
        "ma_co_so": request.MaCS
    }
    
    try:
        db_manager.execute_raw_query(site, query, params)
    except Exception as e:
        # Fallback to standard casing
        query_case = """
            INSERT INTO SinhVien (MaSV, Ho, Ten, NgaySinh, GioiTinh, Email, SoDT, MaCS, IsActive)
            VALUES (:ma_sv, :ho, :ten, :ngay_sinh, :gioi_tinh, :email, :sodt, :ma_cs, 1)
        """
        params_case = {
            "ma_sv": request.MaSV,
            "ho": request.Ho,
            "ten": request.Ten,
            "ngay_sinh": request.NgaySinh,
            "gioi_tinh": request.GioiTinh,
            "email": request.Email,
            "sodt": request.SoDT,
            "ma_cs": request.MaCS
        }
        try:
            db_manager.execute_raw_query(site, query_case, params_case)
        except Exception as err:
            raise HTTPException(status_code=500, detail=f"Database error when inserting student: {str(err)}")

    # 2. Tạo tài khoản đăng nhập (users) trong DB GLOBAL
    try:
        password_hash = hashlib.sha256(request.MaSV.encode()).hexdigest()
        user_query = """
            INSERT INTO users (username, password_hash, role, ma_sv, ho_ten, email, ma_co_so, is_active)
            VALUES (:username, :password_hash, 'HS', :ma_sv, :ho_ten, :email, :ma_co_so, 1)
        """
        db_manager.execute_raw_query("GLOBAL", user_query, {
            "username": request.MaSV,
            "password_hash": password_hash,
            "ma_sv": request.MaSV,
            "ho_ten": f"{request.Ho} {request.Ten}".strip(),
            "email": request.Email or f"{request.MaSV}@school.edu",
            "ma_co_so": request.MaCS
        })
    except Exception as u_err:
        logger.warning(f"Could not automatically create login credentials: {u_err}")

    return {"success": True, "message": "Thêm sinh viên thành công!"}

# ============================================================================
# LOP HOC PHAN ROUTES
# ============================================================================
@app.get("/api/lophocphan")
async def get_lophocphan(
    site: str = Query(..., description="Site: SITE1, SITE2, GLOBAL"),
    limit: int = Query(50, description="Số lượng bản ghi")
):
    """Lấy danh sách lớp học phần theo site"""
    query = f"""
        SELECT TOP {limit} 
            lhp.ma_lop_hp as MaLHP, lhp.ma_hp as MaHP, hp.ten_hp as TenHP, hp.so_tin_chi as SoTC,
            lhp.so_luong_da_dang_ky as SiSoHienTai, lhp.si_so_toi_da as SiSoToiDa,
            lhp.ma_gv as MaGV, gv.ho_ten as TenGV,
            lhp.ma_phong as MaPhong, lhp.hoc_ky as HocKy, lhp.nam_hoc as NamHoc,
            lhp.ma_co_so as MaCS, '' as GioHoc, 2 as Thu
        FROM lop_hoc_phan lhp
        LEFT JOIN hoc_phan hp ON lhp.ma_hp = hp.ma_hp
        LEFT JOIN giang_vien gv ON lhp.ma_gv = gv.ma_gv
        ORDER BY lhp.ma_lop_hp
    """
    try:
        results = db_manager.execute_raw_query(site, query)
        return results
    except Exception:
        query_case = f"""
            SELECT TOP {limit} 
                lhp.MaLHP, lhp.MaHP, hp.TenHP, hp.SoTC,
                lhp.SiSoHienTai, lhp.SiSoToiDa,
                lhp.MaGV, gv.Ho + ' ' + gv.Ten as TenGV,
                lhp.MaPhong, lhp.GioHoc, lhp.Thu,
                lhp.MaCS, lhp.HocKy, lhp.NamHoc
            FROM LopHocPhan lhp
            LEFT JOIN HocPhan hp ON lhp.MaHP = hp.MaHP
            LEFT JOIN GiangVien gv ON lhp.MaGV = gv.MaGV
            WHERE lhp.IsActive = 1
            ORDER BY lhp.MaLHP
        """
        try:
            return db_manager.execute_raw_query(site, query_case)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# ============================================================================
# DANG KY ROUTES
# ============================================================================
@app.post("/api/dangky")
async def register_course(request: DangKyRequest):
    """Đăng ký học phần"""
    result = registration_service.register_course(request.MaSV, request.MaLHP)
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.delete("/api/dangky/{ma_sv}/{ma_lhp}")
async def unregister_course(ma_sv: str, ma_lhp: str):
    """Hủy đăng ký học phần"""
    result = registration_service.unregister_course(ma_sv, ma_lhp)
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/dangky/{ma_sv}")
async def get_dangky_by_sinhvien(ma_sv: str):
    """Lấy danh sách đăng ký của sinh viên"""
    site = db_manager.determine_site_from_student(ma_sv)
    query = """
        SELECT dk.ma_dk as MaDK, dk.ma_sv as MaSV, dk.ma_lop_hp as MaLHP, 
               dk.thoi_gian_dang_ky as NgayDK, dk.trang_thai as TrangThai,
               hp.ten_hp as TenHP, hp.so_tin_chi as SoTC
        FROM dang_ky dk
        INNER JOIN lop_hoc_phan lhp ON dk.ma_lop_hp = lhp.ma_lop_hp
        INNER JOIN hoc_phan hp ON lhp.ma_hp = hp.ma_hp
        WHERE dk.ma_sv = :ma_sv
        ORDER BY dk.thoi_gian_dang_ky DESC
    """
    try:
        results = db_manager.execute_raw_query(site, query, {"ma_sv": ma_sv})
        return results
    except Exception:
        query_case = """
            SELECT dk.MaDK, dk.MaSV, dk.MaLHP, dk.NgayDK, dk.TrangThai,
                   hp.TenHP, hp.SoTC
            FROM DangKy dk
            INNER JOIN LopHocPhan lhp ON dk.MaLHP = lhp.MaLHP
            INNER JOIN HocPhan hp ON lhp.MaHP = hp.MaHP
            WHERE dk.MaSV = :ma_sv
            ORDER BY dk.NgayDK DESC
        """
        try:
            return db_manager.execute_raw_query(site, query_case, {"ma_sv": ma_sv})
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# ============================================================================
# CONCURRENCY ROUTES
# ============================================================================
@app.post("/api/concurrency/register-batch")
async def batch_register(request: BatchDangKyRequest):
    registrations = [(r.MaSV, r.MaLHP) for r in request.registrations]
    results = registration_service.batch_register(registrations, request.site)
    
    success_count = sum(1 for r in results if r.get("success", False))
    fail_count = len(results) - success_count
    
    return {
        "total": len(results),
        "success": success_count,
        "failed": fail_count,
        "results": results
    }

@app.post("/api/concurrency/deadlock-demo")
async def deadlock_simulation(site: str = Query("SITE1")):
    result = deadlock_service.simulate_deadlock_scenario(site)
    return result

# ============================================================================
# DISTRIBUTED QUERIES
# ============================================================================
@app.get("/api/distributed/students-per-site")
async def get_students_per_site():
    """Thống kê số sinh viên theo từng cơ sở"""
    try:
        coso = db_manager.execute_raw_query("GLOBAL", "SELECT ma_co_so as MaCS, ten_co_so as TenCS FROM co_so")
    except Exception:
        coso = db_manager.execute_raw_query("GLOBAL", "SELECT MaCS, TenCS FROM CoSo WHERE IsActive = 1")
        
    results = []
    for cs in coso:
        ma_cs = cs.get("MaCS") or cs.get("ma_co_so")
        ten_cs = cs.get("TenCS") or cs.get("ten_co_so")
        
        # Site 1 (Ngọc Trục) count
        try:
            count_s1 = db_manager.execute_raw_query("SITE1", 
                "SELECT COUNT(*) as cnt FROM sinh_vien WHERE ma_co_so = :ma_cs AND da_xoa = 0",
                {"ma_cs": ma_cs}
            )
        except Exception:
            count_s1 = db_manager.execute_raw_query("SITE1", 
                "SELECT COUNT(*) as cnt FROM SinhVien WHERE MaCS = :ma_cs AND IsActive = 1",
                {"ma_cs": ma_cs}
            )
            
        # Site 2 (Cầu Giấy) count
        try:
            count_s2 = db_manager.execute_raw_query("SITE2", 
                "SELECT COUNT(*) as cnt FROM sinh_vien WHERE ma_co_so = :ma_cs AND da_xoa = 0",
                {"ma_cs": ma_cs}
            )
        except Exception:
            count_s2 = db_manager.execute_raw_query("SITE2", 
                "SELECT COUNT(*) as cnt FROM SinhVien WHERE MaCS = :ma_cs AND IsActive = 1",
                {"ma_cs": ma_cs}
            )
            
        cnt1 = count_s1[0]["cnt"] if count_s1 else 0
        cnt2 = count_s2[0]["cnt"] if count_s2 else 0
        
        results.append({
            "MaCS": ma_cs,
            "TenCS": ten_cs,
            "SoSV_Site1": cnt1,
            "SoSV_Site2": cnt2,
            "TongSoSV": cnt1 + cnt2
        })
    
    return results

@app.get("/api/distributed/most-popular-course")
async def get_most_popular_courses():
    """Tìm học phần có nhiều sinh viên đăng ký nhất"""
    # Try calling SP 2 in GLOBAL
    try:
        results = db_manager.execute_raw_query("GLOBAL", "EXEC sp_TimHocPhan_SVDangKyNhieuNhat")
        if results:
            return results
    except Exception as e:
        logger.warning(f"Error calling sp_TimHocPhan_SVDangKyNhieuNhat: {e}")
        
    # Fallback to local query
    query = """
        SELECT hp.ma_hp as MaHP, hp.ten_hp as TenHP, hp.ma_khoa as Khoa, hp.so_tin_chi as SoTC, 0 as TongSoSVDangKy
        FROM hoc_phan hp
    """
    try:
        return db_manager.execute_raw_query("GLOBAL", query)
    except Exception:
        return db_manager.execute_raw_query("GLOBAL", "SELECT MaHP, TenHP, Khoa, SoTC, 0 as TongSoSVDangKy FROM HocPhan")

@app.get("/api/distributed/cross-site-registrations")
async def get_cross_site_registrations():
    """Danh sách sinh viên đăng ký chéo cơ sở"""
    try:
        # Try calling SP 3 in GLOBAL
        results = db_manager.execute_raw_query("GLOBAL", "EXEC sp_DangKy_ChéoCoSo")
        return {
            "site1_registrations": [r for r in results if "SITE1" in r.get("LoaiDangKyChéo", "")],
            "site2_registrations": [r for r in results if "SITE2" in r.get("LoaiDangKyChéo", "")],
            "total": len(results)
        }
    except Exception as e:
        logger.warning(f"Error calling sp_DangKy_ChéoCoSo: {e}")
        
    return {
        "site1_registrations": [],
        "site2_registrations": [],
        "total": 0
    }

@app.get("/api/distributed/fill-rates")
async def get_fill_rates():
    """Tỷ lệ lấp đầy các lớp học phần"""
    try:
        # Try calling SP 4 in GLOBAL
        results = db_manager.execute_raw_query("GLOBAL", "EXEC sp_TyLeLapDay_LopHocPhan")
        return results
    except Exception as e:
        logger.warning(f"Error calling sp_TyLeLapDay_LopHocPhan: {e}")
        
    return []

@app.get("/api/distributed/classes-by-department")
async def get_classes_by_department(groupBy: str = Query("KHOA")):
    """Thống kê số lớp theo khoa hoặc cơ sở"""
    try:
        # Try calling SP 5 in GLOBAL
        results = db_manager.execute_raw_query("GLOBAL", f"EXEC sp_ThongKe_LopTheoKhoa_CoSo @GroupBy = '{groupBy}'")
        return results
    except Exception as e:
        logger.warning(f"Error calling sp_ThongKe_LopTheoKhoa_CoSo: {e}")
        
    return []

# Include Auth Router
app.include_router(auth_router)
