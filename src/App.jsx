
import React, { useContext, useEffect, useState } from "react";

import {
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  AppBar,
  Toolbar,
  Button,
  Typography,
  Box,
  IconButton,
  Menu,
  Snackbar,
  Alert,
} from "@mui/material";

import { doc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

// ================= IMPORT CÁC TRANG =================
import HocSinh from "./pages/HocSinh";
import Login from "./pages/Login";
import QuanTri from "./pages/QuanTri";

import GiaoVien_Kahoot from "./pages/GiaoVien_Kahoot";
import TongHopDanhGia from "./pages/TongHopDanhGia";
import NhapdiemKTDK from "./pages/NhapdiemKTDK";
import XuatDanhGia from "./pages/XuatDanhGia";
import TongHopKQ from "./pages/TongHopKQ";
import ThongKe from "./pages/ThongKe";
import DanhSachHS from "./pages/DanhSachHS";
import PPCT from "./pages/PPCT";
import TracNghiem from "./pages/TracNghiem";
import SoanDe from "./pages/SoanDe";
import DeThi from "./pages/DeThi";
import TracNghiemTest from "./pages/TracNghiem_Test";
import TracNghiem_OnTap from "./pages/TracNghiem_OnTap";
import PhieuDanhGiaGiaoDuc from "./pages/PhieuDanhGiaGiaoDuc";
import Dashboard from "./pages/Dashboard";
import ChangePasswordDialog from "./dialog/ChangePasswordDialog";
import BangTongHopGiaoDuc from "./pages/BangTongHopGiaoDuc";
import PhieuHocTap from "./pages/PhieuHocTap";
import TracNghiem_Game from "./pages/TracNghiem_Game";
import TracNghiem_DauTruong from "./pages/TracNghiem_DauTruong";
import Tools from "./pages/Tools";

// ================= IMPORT CONTEXT =================
import { StudentProvider } from "./context/StudentContext";
import {
  ConfigProvider,
  ConfigContext,
} from "./context/ConfigContext";

import { TracNghiemProvider } from "./context/TracNghiemContext";
import { StudentDataProvider } from "./context/StudentDataContext";
import { StudentKTDKProvider } from "./context/StudentKTDKContext";
import { AdminProvider } from "./context/AdminContext";
import { SelectedClassProvider } from "./context/SelectedClassContext";

// ================= IMPORT ICON =================
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import AppsIcon from "@mui/icons-material/Apps";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import LockResetIcon from "@mui/icons-material/LockReset";

// =====================================================
// CHUẨN HÓA EXAM TYPE
// =====================================================
const normalizeExamType = (value) => {
  const type = String(value || "").trim().toLowerCase();

  const validTypes = [
    "khobau",
    "dautruong",
    "phieuhoc",
    "kiemtrabaicu",
    "baitaptuan",
    "danhgiatuan",
    "ktdk",
    "ontap",
  ];

  return validTypes.includes(type) ? type : "";
};

// =====================================================
// APP CONTENT
// =====================================================
function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  const { config, setConfig } = useContext(ConfigContext);
  // EXAM TYPE HIỆN TẠI
  const examType = normalizeExamType(config?.examType);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  const [openLogo, setOpenLogo] = useState(false);

  const [openChangePw, setOpenChangePw] = useState(false);
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");

  const [anchorEl, setAnchorEl] = useState(null);
  const openMenu = Boolean(anchorEl);

  // THÔNG BÁO
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // =====================================================
  // TỰ ĐỘNG ĐẶT TÊN TAB THEO ĐƯỜNG DẪN
  // =====================================================
  useEffect(() => {
    const pageTitles = {
      "/": "Đánh giá học sinh",
      "/dashboard": "Đánh giá học sinh",

      "/hocsinh": "Trắc nghiẹm",
      "/giaovien": "Tiến trình",
      "/tonghopdanhgia": "ĐGTX",
      "/ketqua": "Kết quả kiểm tra",
      "/nhapdiemktdk": "Nhập điểm",
      "/xuatdanhgia": "Xuất đánh giá",
      "/danhsach": "Danh sách HS",
      "/ppct": "PPCT",
      "/tracnghiem-gv": "Soạn đề",
      "/tracnghiem-test": "Test đề",
      "/de-thi": "Đề thi",
      "/quan-tri": "Hệ thống",
      "/in-phieu-danh-gia": "In phiếu ĐGHT",
      "/tools": "Tools",

      "/tracnghiem": "Trắc nghiệm",
      "/tracnghiem-ontap": "Ôn tập",
      "/tracnghiem-game": "Đi tìm kho báu",
      "/tracnghiem-dau-truong": "Đấu trường kiến thức",
      "/thongke": "Thống kê",
      "/in-bang-tong-hop": "Bảng tổng hợp",
      "/login": "Đăng nhập",
    };

    const path =
      location.pathname.replace(/\/+$/, "") || "/";

    document.title =
      pageTitles[path] || "Công cụ giảng dạy";
  }, [location.pathname]);

  // =====================================================
  // MENU
  // =====================================================
  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  // =====================================================
  // LẤY TRẠNG THÁI ĐĂNG NHẬP BAN ĐẦU
  // =====================================================
  useEffect(() => {
    const loggedIn =
      localStorage.getItem("loggedIn") === "true";

    setIsLoggedIn(loggedIn);
    setLoading(false);
  }, []);

  // =====================================================
  // THEO DÕI ĐĂNG NHẬP GIỮA CÁC TAB
  // =====================================================
  useEffect(() => {
    const handleStorageChange = () => {
      setIsLoggedIn(
        localStorage.getItem("loggedIn") === "true"
      );
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange
      );
    };
  }, []);

  // =====================================================
  // ĐĂNG XUẤT
  // =====================================================
  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("account");

    setIsLoggedIn(false);

    setConfig((prev) => ({
      ...prev,
      login: false,
    }));

    setAnchorEl(null);

    setTimeout(() => {
      navigate("/hocsinh", { replace: true });
    }, 0);

    setTimeout(() => {
      const docRef = doc(db, "CONFIG", "config");

      setDoc(
        docRef,
        { login: false },
        { merge: true }
      ).catch(() => {});
    }, 0);
  };

  // =====================================================
  // THAY ĐỔI HỌC KỲ
  // =====================================================
  const handleHocKyChange = (e) => {
    const hocKy = e.target.value;

    const newConfig = {
      ...config,
      hocKy,
    };

    setConfig(newConfig);

    localStorage.setItem(
      "appConfig",
      JSON.stringify(newConfig)
    );
  };

  // =====================================================
  // ĐỔI MẬT KHẨU
  // =====================================================
  const handleChangePassword = async () => {
    if (!newPw.trim()) {
      setPwError("Mật khẩu mới không được để trống!");
      return;
    }

    if (newPw !== confirmPw) {
      setPwError("Mật khẩu nhập lại không khớp!");
      return;
    }

    setPwError("");
    setOpenChangePw(false);

    const docId = "ADMIN";

    try {
      await setDoc(
        doc(db, "MATKHAU", docId),
        {
          pass: newPw,
        }
      );

      setSnackbar({
        open: true,
        message: "Đổi mật khẩu thành công!",
        severity: "success",
      });
    } catch (err) {
      console.error("Lỗi lưu mật khẩu:", err);

      setSnackbar({
        open: true,
        message: "Lưu mật khẩu thất bại!",
        severity: "error",
      });
    }

    setNewPw("");
    setConfirmPw("");
  };

  // =====================================================
  // ĐÓNG THÔNG BÁO
  // =====================================================
  const handleCloseSnackbar = (event, reason) => {
    if (reason === "clickaway") return;

    setSnackbar((prev) => ({
      ...prev,
      open: false,
    }));
  };

  // =====================================================
  // LOADING
  // =====================================================
  if (loading) return null;

  // =====================================================
  // GIAO DIỆN
  // =====================================================
  return (
    <>
      <AppBar
        position="fixed"
        sx={{ background: "#1976d2" }}
      >
        <Toolbar
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1,
            minHeight: "48px !important",
            paddingTop: 0,
            paddingBottom: 0,
            overflowX: "auto",
            whiteSpace: "nowrap",
          }}
        >
          {/* LOGO + DASHBOARD */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Box
              component="img"
              src="/Logo.png"
              alt="Logo"
              onClick={() => setOpenLogo(true)}
              sx={{
                height: 34,
                flexShrink: 0,
                ml: { xs: -1, sm: -2 },
                mr: 1,
                cursor: "pointer",
              }}
            />

            <Button
              onClick={() =>
                navigate(
                  isLoggedIn ? "/dashboard" : "/hocsinh"
                )
              }
              sx={{
                color: "#fff",
                textTransform: "none",
                fontWeight: 500,
              }}
            >
              {isLoggedIn ? "DASHBOARD" : "HỌC SINH"}
            </Button>
          </Box>

          {/* KHU VỰC TÀI KHOẢN */}
          {isLoggedIn ? (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              {/* NĂM HỌC */}
              <Box
                sx={{
                  px: 1.5,
                  py: 0.4,
                  borderRadius: 999,
                  fontSize: 14,
                  bgcolor: "rgba(255,255,255,0.12)",
                  color: "#fff",
                  whiteSpace: "nowrap",
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: {
                      xs: "none",
                      sm: "inline",
                    },
                  }}
                >
                  Năm học:{" "}
                </Box>

                {config?.namHoc || "2026-2027"}
              </Box>

              {/* ICON TÀI KHOẢN */}
              <Box
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  bgcolor: "#FFD700",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  boxShadow:
                    "0 2px 8px rgba(255,215,0,0.4)",
                }}
              >
                <AdminPanelSettingsIcon
                  sx={{
                    color: "#5D4037",
                    fontSize: 22,
                  }}
                />
              </Box>

              {/* MENU */}
              <IconButton
                onClick={handleMenuOpen}
                sx={{ color: "#fff" }}
              >
                <AppsIcon />
              </IconButton>
            </Box>
          ) : (
            <Button
              component={Link}
              to="/login"
              sx={{
                color: "#fff",
                ml: "auto",
                textDecoration: "none",
                "&:hover": {
                  color: "#fff",
                  textDecoration: "none",
                },
                "&:visited": {
                  color: "#fff",
                },
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <LoginIcon sx={{ fontSize: 20 }} />
              Đăng nhập
            </Button>
          )}
        </Toolbar>
      </AppBar>

      {/* MENU TÀI KHOẢN */}
      <Menu
        anchorEl={anchorEl}
        open={openMenu}
        onClose={handleMenuClose}
        PaperProps={{
          sx: {
            width: 180,
            overflow: "hidden",
            boxShadow:
              "0 12px 35px rgba(0,0,0,0.18)",
            p: 0,
          },
        }}
      >
        {/* HEADER */}
        <Box
          sx={{
            px: 2,
            py: 1.5,
            bgcolor: "#fff",
            fontWeight: 600,
            fontSize: 14,
            borderBottom: "1px solid #eee",
            color: "#d32f2f",
          }}
        >
          THÔNG TIN
        </Box>

        {/* ĐỔI MẬT KHẨU */}
        <Box
          onClick={() => {
            handleMenuClose();
            setOpenChangePw(true);
          }}
          sx={{
            px: 2,
            py: 1.5,
            cursor: "pointer",
            bgcolor: "#f5f7fa",
            transition: "0.2s",
            display: "flex",
            alignItems: "center",
            gap: 1,
            "&:hover": {
              bgcolor: "#e9eef5",
            },
          }}
        >
          <LockResetIcon
            sx={{
              fontSize: 18,
              color: "#1976d2",
            }}
          />
          Đổi mật khẩu
        </Box>

        <Box
          sx={{
            height: "1px",
            bgcolor: "#e5e7eb",
            mx: 1,
          }}
        />

        {/* ĐĂNG XUẤT */}
        <Box
          onClick={() => {
            handleMenuClose();
            handleLogout();
          }}
          sx={{
            px: 2,
            py: 1.5,
            cursor: "pointer",
            bgcolor: "#f5f7fa",
            transition: "0.2s",
            display: "flex",
            alignItems: "center",
            gap: 1,
            "&:hover": {
              bgcolor: "#e9eef5",
            },
          }}
        >
          <LogoutIcon
            sx={{
              fontSize: 18,
              color: "#d32f2f",
            }}
          />
          Đăng xuất
        </Box>
      </Menu>

      {/* DIALOG ĐỔI MẬT KHẨU */}
      <ChangePasswordDialog
        open={openChangePw}
        onClose={() => setOpenChangePw(false)}
        newPw={newPw}
        confirmPw={confirmPw}
        setNewPw={setNewPw}
        setConfirmPw={setConfirmPw}
        pwError={pwError}
        onSave={handleChangePassword}
      />

      {/* PHÓNG TO LOGO */}
      {openLogo && (
        <Box
          onClick={() => setOpenLogo(false)}
          sx={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            bgcolor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
            cursor: "pointer",
          }}
        >
          <Box
            onClick={() => setOpenLogo(false)}
            sx={{
              width: "clamp(180px, 60vw, 320px)",
              height: "clamp(180px, 60vw, 320px)",
              bgcolor: "white",
              borderRadius: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow:
                "0 10px 40px rgba(0,0,0,0.5)",
              animation: "zoomIn 0.3s ease",
            }}
          >
            <Box
              component="img"
              src="/Logo.png"
              alt="Logo lớn"
              sx={{
                maxWidth: "85%",
                maxHeight: "85%",
                objectFit: "contain",
              }}
            />
          </Box>
        </Box>
      )}

      {/* THÔNG BÁO */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3500}
        onClose={handleCloseSnackbar}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "center",
        }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* NỘI DUNG CÁC TRANG */}
      <Box sx={{ paddingTop: "44px" }}>
        <Routes>
          {/* ROOT */}
          <Route
            path="/"
            element={
              <Navigate
                to="/dashboard"
                replace
              />
            }
          />

          {/* LOGIN */}
          <Route
            path="/login"
            element={<Login />}
          />

          {/* DASHBOARD */}
          <Route
            path="/dashboard"
            element={
              isLoggedIn ? (
                <Dashboard isLoggedIn={isLoggedIn} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* ================= PUBLIC ================= */}

          <Route
            path="/hocsinh"
            element={<HocSinh />}
          />

          {/* PHIẾU HỌC TẬP */}
          <Route
            path="/phieuhoctap"
            element={<PhieuHocTap />}
          />

          {/* TRẮC NGHIỆM */}
          <Route
            path="/tracnghiem"
            element={<TracNghiem />}
          />

          {/* ÔN TẬP */}
          <Route
            path="/tracnghiem-ontap"
            element={<TracNghiem_OnTap />}
          />

          {/* ĐI TÌM KHO BÁU */}
          <Route
            path="/tracnghiem-game"
            element={<TracNghiem_Game />}
          />

          {/* ĐẤU TRƯỜNG KIẾN THỨC */}
          <Route
            path="/tracnghiem-dau-truong"
            element={<TracNghiem_DauTruong />}
          />

          {/* PRIVATE FUNCTIONS */}
          <Route
            path="/giaovien"
            element={
              isLoggedIn ? (
                <GiaoVien_Kahoot />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/danhsach"
            element={
              isLoggedIn ? (
                <DanhSachHS />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/ppct"
            element={<PPCT />}
          />

          <Route
            path="/tonghopdanhgia"
            element={
              <TongHopDanhGia
                isLoggedIn={isLoggedIn}
              />
            }
          />

          <Route
            path="/nhapdiemktdk"
            element={
              isLoggedIn ? (
                <NhapdiemKTDK />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/xuatdanhgia"
            element={
              isLoggedIn ? (
                <XuatDanhGia />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/in-phieu-danh-gia"
            element={
              isLoggedIn ? (
                <PhieuDanhGiaGiaoDuc />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/ketqua"
            element={
              isLoggedIn ? (
                <TongHopKQ />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/thongke"
            element={
              isLoggedIn ? (
                <ThongKe />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/tracnghiem-gv"
            element={
              isLoggedIn ? (
                <SoanDe />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/tracnghiem-test"
            element={
              isLoggedIn ? (
                <TracNghiemTest />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/de-thi"
            element={
              isLoggedIn ? (
                <DeThi />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/quan-tri"
            element={
              isLoggedIn ? (
                <QuanTri />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/in-bang-tong-hop"
            element={<BangTongHopGiaoDuc />}
          />

          <Route
            path="/tools"
            element={<Tools />}
          />
        </Routes>
      </Box>
    </>
  );
}

// =====================================================
// APP ROOT
// =====================================================
export default function App() {
  return (
    <ConfigProvider>
      <SelectedClassProvider>
        <AdminProvider>
          <TracNghiemProvider>
            <StudentProvider>
              <StudentDataProvider>
                <StudentKTDKProvider>
                  <AppContent />
                </StudentKTDKProvider>
              </StudentDataProvider>
            </StudentProvider>
          </TracNghiemProvider>
        </AdminProvider>
      </SelectedClassProvider>
    </ConfigProvider>
  );
}
