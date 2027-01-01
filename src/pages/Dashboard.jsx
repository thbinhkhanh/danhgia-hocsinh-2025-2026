
import React, { useState } from "react";

import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  Tooltip,
  Drawer,
  useMediaQuery,
} from "@mui/material";

import { Outlet, useLocation, useNavigate } from "react-router-dom";

// ================= ICONS =================
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import EditNoteRoundedIcon from "@mui/icons-material/EditNoteRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";
import BuildRoundedIcon from "@mui/icons-material/BuildRounded";

import MenuOpenRoundedIcon from "@mui/icons-material/MenuOpenRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";

// ================= MENU ITEMS =================
const menuItems = [
  { label: "Phòng thi trực tuyến", path: "/dashboard/hocsinh", icon: <SchoolRoundedIcon /> },
  { label: "Tiến trình kiểm tra", path: "/giaovien", icon: <TimelineRoundedIcon /> },
  { label: "Quá trình học tập", path: "/tonghopdanhgia", icon: <FactCheckRoundedIcon /> },
  { label: "Kết quả kiểm tra", path: "/ketqua", icon: <BarChartRoundedIcon /> },
  { label: "Nhập điểm KTĐK", path: "/nhapdiemktdk", icon: <EditNoteRoundedIcon /> },
  { label: "Thống kê KTĐK", path: "/thongke", icon: <InsightsRoundedIcon /> },
  { label: "Xuất kết quả KTĐK", path: "/xuatdanhgia", icon: <FileDownloadRoundedIcon /> },
  { label: "Danh sách HS", path: "/danhsach", icon: <GroupsRoundedIcon /> },
  { label: "Phân phối chương trình", path: "/ppct", icon: <MenuBookRoundedIcon /> },
  { label: "Soạn đề", path: "/tracnghiem-gv", icon: <AutoAwesomeRoundedIcon /> },
  { label: "Đề thi học kì", path: "/de-thi", icon: <DescriptionRoundedIcon /> },
  { label: "In phiếu đánh giá", path: "/in-phieu-danh-gia", icon: <PrintRoundedIcon /> },
  { label: "Công cụ hỗ trợ", path: "/tools", icon: <BuildRoundedIcon /> },
  { label: "Cài đặt hệ thống", path: "/quan-tri", icon: <SettingsRoundedIcon /> },
];

// ================= DASHBOARD HOME =================
function DashboardHome() {
  return (
    <Box
      sx={{
        minHeight: 230,
        p: { xs: 3, md: 4 },
        borderRadius: 3,
        bgcolor: "#fff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 3px 12px rgba(15,23,42,0.04)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
      }}
    >
      <SchoolRoundedIcon
        sx={{ fontSize: 58, color: "#1976d2", mb: 1.5 }}
      />

      <Typography
        fontSize={{ xs: 17, sm: 20 }}
        fontWeight={700}
        color="#263238"
      >
        HỆ THỐNG QUẢN LÝ GIÁO DỤC
      </Typography>

      <Typography fontSize={14} color="#78909c" sx={{ mt: 1 }}>
        Trường Tiểu học Bình Khánh
      </Typography>

      <Typography fontSize={13} color="#94a3b8" sx={{ mt: 2 }}>
        Vui lòng chọn một chức năng ở menu bên trái.
      </Typography>
    </Box>
  );
}

// ================= DASHBOARD =================
export default function Dashboard({ isLoggedIn }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Điện thoại: màn hình rộng tối đa 767px
  const isMobile = useMediaQuery("(max-width:767px)");

  // Desktop: thu gọn / mở rộng
  const [collapsed, setCollapsed] = useState(true);

  // Mobile: bật / ẩn hoàn toàn menu
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isLoggedIn) {
    return null;
  }

  const activePath = location.pathname;

  // ================= CHỌN MENU =================
  const handleMenuClick = (path) => {
    navigate(path);

    if (isMobile) {
      setMobileMenuOpen(false);
    }
  };

  // ================= KIỂM TRA MENU ĐANG CHỌN =================
  const isSelected = (path) => {
    return (
      activePath === path ||
      (path !== "/dashboard/hocsinh" &&
        activePath.startsWith(`${path}/`))
    );
  };

  // ================= STYLE MENU ITEM =================
  const getMenuItemSx = (selected, compact = false) => ({
    mx: 1,
    my: 0.35,
    px: compact ? 0 : 2,
    py: 1.25,
    minHeight: 47,
    borderRadius: "9px",
    color: "#fff",
    justifyContent: compact ? "center" : "flex-start",
    transition: "all .2s ease",

    "& .MuiListItemIcon-root": {
      minWidth: compact ? 0 : 38,
      color: "#fff",
      justifyContent: "center",
    },

    "& .MuiListItemIcon-root svg": {
      fontSize: 21,
    },

    "& .MuiListItemText-primary": {
      fontSize: 14,
      fontWeight: selected ? 700 : 500,
      whiteSpace: "nowrap",
      color: "#fff",
    },

    "&:hover": {
      bgcolor: "rgba(255,255,255,0.14)",
      transform: compact ? "none" : "translateX(3px)",
    },

    "&.Mui-selected": {
      bgcolor: "#fff",
      color: "#1565c0",
      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",

      "& .MuiListItemIcon-root": {
        color: "#1565c0",
      },

      "& .MuiListItemText-primary": {
        color: "#1565c0",
        fontWeight: 700,
      },
    },

    "&.Mui-selected:hover": {
      bgcolor: "#eaf3ff",
    },
  });

  // ================= RENDER MENU =================
  const renderMenuItems = (compact = false) => (
    <List disablePadding>
      {menuItems.map((item) => {
        const selected = isSelected(item.path);

        return (
          <Tooltip
            key={item.path}
            title={compact ? item.label : ""}
            placement="right"
            arrow
            disableHoverListener={isMobile}
          >
            <ListItemButton
              onClick={() => handleMenuClick(item.path)}
              selected={selected}
              sx={getMenuItemSx(selected, compact)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>

              {!compact && (
                <ListItemText primary={item.label} />
              )}
            </ListItemButton>
          </Tooltip>
        );
      })}
    </List>
  );

  return (
    <Box
      sx={{
        height: "calc(100vh - 44px)",
        minHeight: 0,
        display: "flex",
        bgcolor: "#f3f6fa",
        fontFamily: '"Segoe UI", Arial, sans-serif',
        overflow: "hidden",
      }}
    >
      {/* =====================================================
          DESKTOP SIDEBAR
      ===================================================== */}
      {!isMobile && (
        <Box
          sx={{
            width: collapsed ? 76 : 285,
            flexShrink: 0,
            color: "#fff",
            background:
              "linear-gradient(160deg, #102b57 0%, #1555a5 52%, #287de0 100%)",
            borderRight: "1px solid #102b57",
            display: "flex",
            flexDirection: "column",
            height: "100%",
            minHeight: 0,
            transition: "width .25s ease",
            overflow: "hidden",
          }}
        >
          {/* SIDEBAR HEADER */}
          <Box
            sx={{
              minHeight: 58,
              flexShrink: 0,
              px: collapsed ? 1 : 2.5,
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "space-between",
              gap: 1,
            }}
          >
            {!collapsed && (
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: 0.5,
                  color: "#fff",
                  whiteSpace: "nowrap",
                  mt: 1,
                }}
              >
                DANH MỤC CHỨC NĂNG
              </Typography>
            )}

            <Tooltip
              title={collapsed ? "Mở rộng menu" : "Thu hẹp menu"}
              placement="right"
            >
              <IconButton
                onClick={() => setCollapsed((prev) => !prev)}
                size="small"
                sx={{
                  color: "#fff",
                  bgcolor: "rgba(255,255,255,0.13)",
                  borderRadius: 2,
                  "&:hover": {
                    bgcolor: "rgba(255,255,255,0.25)",
                  },
                }}
              >
                {collapsed ? (
                  <MenuRoundedIcon />
                ) : (
                  <MenuOpenRoundedIcon />
                )}
              </IconButton>
            </Tooltip>
          </Box>

          <Divider
            sx={{
              borderColor: "rgba(255,255,255,0.22)",
              mx: 1.5,
              flexShrink: 0,
            }}
          />

          {/* MENU - CUỘN ĐỘC LẬP */}
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
              overscrollBehavior: "contain",
              py: 1.5,

              "&::-webkit-scrollbar": {
                width: 5,
              },

              "&::-webkit-scrollbar-thumb": {
                bgcolor: "rgba(255,255,255,0.35)",
                borderRadius: 5,
              },

              "&::-webkit-scrollbar-thumb:hover": {
                bgcolor: "rgba(255,255,255,0.6)",
              },
            }}
          >
            {renderMenuItems(collapsed)}
          </Box>

          {/* FOOTER */}
          {!collapsed && (
            <Box
              sx={{
                p: 2,
                flexShrink: 0,
                borderTop: "1px solid rgba(255,255,255,0.22)",
                textAlign: "center",
                bgcolor: "#0d47a1",
              }}
            >
              <Typography
                fontSize={11}
                color="rgba(255,255,255,0.8)"
              >
                © Trường Tiểu học Bình Khánh
              </Typography>
            </Box>
          )}
        </Box>
      )}

      {/* =====================================================
          MOBILE DRAWER
      ===================================================== */}
      {isMobile && (
        <Drawer
          anchor="left"
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          ModalProps={{
            keepMounted: true,
          }}
          PaperProps={{
            sx: {
              width: 285,
              maxWidth: "82vw",
              color: "#fff",
              background:
                "linear-gradient(160deg, #102b57 0%, #1555a5 52%, #287de0 100%)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            },
          }}
        >
          {/* DRAWER HEADER */}
          <Box
            sx={{
              minHeight: 62,
              px: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <Typography
              fontSize={14}
              fontWeight={700}
              letterSpacing={0.5}
            >
              DANH MỤC CHỨC NĂNG
            </Typography>

            <IconButton
              onClick={() => setMobileMenuOpen(false)}
              sx={{
                color: "#fff",
                bgcolor: "rgba(255,255,255,0.13)",
                borderRadius: 2,
                "&:hover": {
                  bgcolor: "rgba(255,255,255,0.25)",
                },
              }}
            >
              <MenuOpenRoundedIcon />
            </IconButton>
          </Box>

          <Divider
            sx={{
              borderColor: "rgba(255,255,255,0.22)",
              flexShrink: 0,
            }}
          />

          {/* MOBILE MENU */}
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
              overscrollBehavior: "contain",
              py: 1.5,

              "&::-webkit-scrollbar": {
                width: 5,
              },

              "&::-webkit-scrollbar-thumb": {
                bgcolor: "rgba(255,255,255,0.35)",
                borderRadius: 5,
              },
            }}
          >
            {renderMenuItems(false)}
          </Box>

          {/* DRAWER FOOTER */}
          <Box
            sx={{
              p: 2,
              textAlign: "center",
              bgcolor: "#0d47a1",
              borderTop: "1px solid rgba(255,255,255,0.22)",
              flexShrink: 0,
            }}
          >
            <Typography
              fontSize={11}
              color="rgba(255,255,255,0.8)"
            >
              © Trường Tiểu học Bình Khánh
            </Typography>
          </Box>
        </Drawer>
      )}

      {/* =====================================================
          CONTENT AREA
      ===================================================== */}
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          height: "100%",
          p: {
            xs: 1.2,
            sm: 3,
            md: 4,
          },
          overflowY: "auto",
          overflowX: "hidden",
          overscrollBehavior: "contain",
          bgcolor: "#f3f6fa",
        }}
      >
        {/* =================================================
            MOBILE TOOLBAR
        ================================================= */}
        {isMobile && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              mb: 1.5,
              p: 1,
              bgcolor: "#fff",
              borderRadius: 2,
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(15,23,42,0.05)",
            }}
          >
            {/* NÚT BẬT MENU */}
            <Tooltip title="Mở danh mục chức năng">
              <IconButton
                onClick={() => setMobileMenuOpen(true)}
                sx={{
                  bgcolor: "#1565c0",
                  color: "#fff",
                  borderRadius: 2,
                  width: 42,
                  height: 42,
                  flexShrink: 0,

                  "&:hover": {
                    bgcolor: "#0d47a1",
                  },
                }}
              >
                <MenuRoundedIcon />
              </IconButton>
            </Tooltip>

            {/* TIÊU ĐỀ */}
            <Box sx={{ minWidth: 0 }}>
              <Typography
                fontSize={13}
                fontWeight={800}
                color="#17365d"
                noWrap
              >
                HỆ THỐNG QUẢN LÝ GIÁO DỤC
              </Typography>

              <Typography
                fontSize={11}
                color="#78909c"
                noWrap
              >
                Trường Tiểu học Bình Khánh
              </Typography>
            </Box>
          </Box>
        )}

        {/* =================================================
            TRANG CHỦ
        ================================================= */}
        {activePath === "/dashboard" ? (
          <Box
            sx={{
              width: "100%",
              minHeight: { xs: 350, md: 390 },
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "42% 58%",
              },
              bgcolor: "#fff",
              borderRadius: "10px",
              overflow: "hidden",
              border: "1px solid #e1e8f0",
              boxShadow: "0 8px 30px rgba(25,60,100,0.07)",
            }}
          >
            {/* BÊN TRÁI: ẢNH NỀN */}
            <Box
              sx={{
                position: "relative",
                minHeight: { xs: 220, md: 390 },
                backgroundImage: `
                  linear-gradient(
                    180deg,
                    rgba(13,71,161,0.08) 0%,
                    rgba(13,71,161,0.18) 100%
                  ),
                  url("/images/background.webp")
                `,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                p: { xs: 3, md: 4 },
                color: "#fff",
              }}
            >
            </Box>

            {/* BÊN PHẢI: NỘI DUNG */}
            <Box
              sx={{
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: {
                  xs: "center",
                  md: "flex-start",
                },
                textAlign: {
                  xs: "center",
                  md: "left",
                },
                px: { xs: 3, sm: 4, md: 5 },
                py: { xs: 4, md: 5 },
              }}
            >
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                  mb: 2.5,
                  px: 1.5,
                  py: 0.7,
                  borderRadius: "20px",
                  bgcolor: "#edf5ff",
                }}
              >
                <Box
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    bgcolor: "#1976d2",
                  }}
                />

                <Typography
                  sx={{
                    color: "#1976d2",
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 1.2,
                  }}
                >
                  EDUCATION MANAGEMENT
                </Typography>
              </Box>

              <Typography
                sx={{
                  color: "#17365d",
                  fontSize: {
                    xs: 22,
                    sm: 25,
                    md: 29,
                  },
                  fontWeight: 800,
                  lineHeight: 1.4,
                  maxWidth: 500,
                }}
              >
                HỆ THỐNG QUẢN LÝ GIÁO DỤC
              </Typography>

              <Typography
                sx={{
                  color: "#1976d2",
                  fontSize: {
                    xs: 16,
                    md: 19,
                  },
                  fontWeight: 600,
                  mt: 1.5,
                }}
              >
                Trường Tiểu học Bình Khánh
              </Typography>

              <Box
                sx={{
                  width: 55,
                  height: 3,
                  bgcolor: "#42a5f5",
                  borderRadius: 5,
                  my: 2.5,
                }}
              />

              <Typography
                sx={{
                  color: "#64748b",
                  fontSize: 14,
                  lineHeight: 1.9,
                  maxWidth: 440,
                }}
              >
                Chào mừng bạn đến với hệ thống quản lý và hỗ trợ hoạt động
                giáo dục. Hãy lựa chọn chức năng phù hợp tại danh mục bên
                trái để bắt đầu làm việc.
              </Typography>
            </Box>
          </Box>
        ) : (
          <Outlet />
        )}
      </Box>
    </Box>
  );
}

export { DashboardHome };
