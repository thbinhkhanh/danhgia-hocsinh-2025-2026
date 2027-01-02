
import React, { useState, useEffect, useContext } from "react";

// ================= MUI =================
import {
  Box,
  Card,
  Typography,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  IconButton,
  Tooltip,
  Snackbar,
  Alert,
} from "@mui/material";

// ================= FIREBASE =================
import { db } from "../firebase";

// ================= CONTEXT =================
import { StudentDataContext } from "../context/StudentDataContext";
import { ConfigContext } from "../context/ConfigContext";
import { StudentKTDKContext } from "../context/StudentKTDKContext";
import { useSelectedClass } from "../context/SelectedClassContext";

// ================= ICONS =================
import SaveIcon from "@mui/icons-material/Save";
import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";

// ================= UTILS =================
import { exportEvaluationToExcelFromTable } from "../utils/exportExcelFromTable";
import { handleSaveAll as handleSaveAllUtil } from "../utils/saveEvaluationData";
import { createFetchStudents } from "../utils/fetchStudents";

import BangTongHopDGTX from "../components/BangTongHopDGTX";

export default function TongHopDanhGia() {
  // ================= CONTEXT =================
  const { studentData, setStudentData } = useContext(StudentDataContext);
  const { config } = useContext(ConfigContext);

  const { setDgtxMucDatForClass } = useContext(StudentKTDKContext);

  const {
    classes,
    selectedClass,
    setSelectedClass,
  } = useSelectedClass();

  // ================= CONFIG =================
  const namHocKey = (config?.namHoc || "2026-2027").replace(/-/g, "_");
  const selectedSemester = config?.hocKy || "Giữa kỳ I";

  const hocKyMap = {
    "Giữa kỳ I": { from: 1, to: 9 },
    "Cuối kỳ I": { from: 10, to: 18 },
    "Giữa kỳ II": { from: 19, to: 27 },
    "Cuối năm": { from: 28, to: 35 },
  };

  // ================= STATE =================
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedWeek, setSelectedWeek] = useState(null);
  const [showWeeks, setShowWeeks] = useState(true);
  const [, setLoadingMessage] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // =====================================================
  // QUY ĐỔI TRẠNG THÁI
  // =====================================================
  const quyDoiTrangThai = (status) => {
    const value = String(status || "").trim();

    if (value === "Hoàn thành tốt") return "T";
    if (value === "Hoàn thành") return "H";
    if (value === "Chưa hoàn thành") return "C";

    if (["T", "H", "C"].includes(value)) return value;

    return "";
  };

  // =====================================================
  // TÍNH ĐIỂM TRUNG BÌNH THEO KHOẢNG TUẦN
  // =====================================================
  function tinhDiemTrungBinhTheoKhoang(statusByWeek, from, to) {
    const diemMap = {
      T: 3,
      H: 2,
      C: 1,
    };

    let tong = 0;
    let dem = 0;

    for (let i = from; i <= to; i++) {
      const raw = statusByWeek?.[`tuan_${i}`];

      if (!raw || typeof raw !== "object") continue;

      const danhGia = [
        raw.hs,
        raw.gv,
        raw.KTBC_diem,
        raw.PHT_diem,
        raw.GAME_diem,
        raw.DT_diem,
      ];

      const diemTuan = danhGia
        .map((value) => {
          const short = quyDoiTrangThai(value);
          return short ? diemMap[short] : null;
        })
        .filter((value) => value !== null);

      if (diemTuan.length > 0) {
        const diemTrungBinhTuan =
          diemTuan.reduce((sum, diem) => sum + diem, 0) /
          diemTuan.length;

        tong += diemTrungBinhTuan;
        dem++;
      }
    }

    return {
      diemTB: dem > 0 ? tong / dem : null,
    };
  }

  // =====================================================
  // TÍNH MỨC ĐẠT HỌC SINH
  // =====================================================
  function danhGiaHocSinh(student, from, to) {
    const { diemTB } = tinhDiemTrungBinhTheoKhoang(
      student.statusByWeek,
      from,
      to
    );

    if (diemTB === null) {
      return { xepLoai: "" };
    }

    let xepLoai = "";

    if (diemTB >= 2.5) {
      xepLoai = "T";
    } else if (diemTB >= 1.5) {
      xepLoai = "H";
    } else {
      xepLoai = "C";
    }

    return { xepLoai };
  }

  // =====================================================
  // TÍNH MỨC ĐẠT HỌC SINH, GIÁO VIÊN VÀ CHUNG
  // =====================================================
  function tinhMucDat(student) {
    const mucDatHocSinh = String(student.xepLoai || "").trim();
    const mucDatGiaoVien = String(student.dgtx_gv || "").trim();

    // Ưu tiên mức đạt Giáo viên.
    // Nếu Giáo viên chưa đánh giá thì lấy mức đạt Học sinh.
    const mucDatChung = mucDatGiaoVien || mucDatHocSinh;

    return {
      ...student,
      xepLoai: mucDatHocSinh,
      dgtx_gv: mucDatGiaoVien,
      dgtx: mucDatChung,
    };
  }

  // =====================================================
  // TÍNH MỨC ĐẠT VÀ CẬP NHẬT CONTEXT
  // =====================================================
  const setStudentsCalculated = (data) => {
    if (!Array.isArray(data)) {
      setStudents([]);
      return;
    }

    // Tính mức đạt Học sinh, Giáo viên và mức đạt chung
    const calculatedStudents = data.map(tinhMucDat);

    // Cập nhật danh sách hiển thị
    setStudents(calculatedStudents);

    // Xác định khóa lưu trong Context
    const classKey = selectedClass?.replace(/\./g, "_");

    const subjectKey =
      selectedSubject === "Công nghệ" ? "CongNghe" : "TinHoc";

    const termMap = {
      "Giữa kỳ I": "GKI",
      "Cuối kỳ I": "CKI",
      "Giữa kỳ II": "GKII",
      "Cuối năm": "CN",
    };

    const termDoc = termMap[selectedSemester];

    if (!classKey || !termDoc) return;

    // Tạo bản đồ mức đạt chung theo mã định danh học sinh
    const dgtxMap = {};

    calculatedStudents.forEach((student) => {
      if (!student.maDinhDanh) return;

      dgtxMap[student.maDinhDanh] = student.dgtx || "";
    });

    // Cập nhật Context để NhapdiemKTDK tái sử dụng
    setDgtxMucDatForClass(
      namHocKey,
      classKey,
      subjectKey,
      termDoc,
      dgtxMap
    );
  };

  // =====================================================
  // LƯU XẾP LOẠI - CHỈ GỌI KHI BẤM NÚT LƯU
  // =====================================================
  const handleSaveAll = async () => {
    await handleSaveAllUtil({
      students,
      config,
      selectedClass,
      selectedSubject,
      namHocKey,
      setStudentData,
      setSnackbar,
    });
  };

  // =====================================================
  // ĐỒNG BỘ CONFIG VÀO BỘ LỌC
  // =====================================================
  useEffect(() => {
    if (!config) return;

    setSelectedWeek(config.tuan || 1);

    setSelectedSubject((prev) => {
      return prev || config.mon || "Tin học";
    });
  }, [config]);

  // =====================================================
  // LẤY DỮ LIỆU HỌC SINH
  // =====================================================
  const fetchStudents = createFetchStudents({
    selectedClass,
    selectedSubject,
    setLoadingMessage,
    selectedSemester,
    config,
    studentData,
    setStudents: setStudentsCalculated,
    setDgtxMucDatForClass,
    namHocKey,
    db,
    hocKyMap,
    quyDoiTrangThai,
    danhGiaHocSinh,
    setStudentData,
  });

  // =====================================================
  // TỰ ĐỘNG LẤY DỮ LIỆU KHI ĐỔI LỚP / MÔN / HỌC KỲ
  // =====================================================
  useEffect(() => {
    if (!selectedClass || !selectedSubject) return;

    fetchStudents();
  }, [selectedClass, selectedSubject, selectedSemester]);

// LÀM MỚI: CHỈ ĐỌC DỮ LIỆU VÀ TÍNH TOÁN
// KHÔNG GHI FIRESTORE
// =====================================================
  const handleRefresh = async () => {
    try {
      if (!selectedClass || !selectedSubject) return;

      // Bỏ qua cache, lấy dữ liệu mới từ Firestore
      const data = await fetchStudents({
        forceReload: true,
        readOnly: true,
      });

      // Nếu hàm fetchStudents trả về danh sách học sinh
      if (Array.isArray(data)) {
        setStudentsCalculated(data);
      }

      setSnackbar({
        open: true,
        message: "Đã làm mới dữ liệu!",
        severity: "success",
      });
    } catch (error) {
      console.error("Lỗi khi làm mới dữ liệu:", error);

      setSnackbar({
        open: true,
        message: "Làm mới dữ liệu thất bại!",
        severity: "error",
      });
    }
  };

  // =====================================================
  // XUẤT EXCEL
  // =====================================================
  const handleDownload = () => {
    try {
      const {
        from: weekFrom,
        to: weekTo,
      } = hocKyMap[selectedSemester] || {
        from: 1,
        to: 9,
      };

      exportEvaluationToExcelFromTable(
        students,
        selectedClass,
        weekFrom,
        weekTo
      );
    } catch (error) {
      console.error("Lỗi khi xuất Excel:", error);
    }
  };

  // =====================================================
  // SNACKBAR
  // =====================================================
  const snackbarStyleMap = {
    success: {
      bgcolor: "#2e7d32",
      color: "#fff",
      fontWeight: 500,
    },
    error: {
      bgcolor: "#d32f2f",
      color: "#fff",
    },
    warning: {
      bgcolor: "#ed6c02",
      color: "#fff",
    },
    info: {
      bgcolor: "#0288d1",
      color: "#fff",
    },
  };

  // =====================================================
  // RENDER
  // =====================================================
  return (
    <Box sx={{ minHeight: "100vh", pt: -2 }}>
      <Card
        elevation={6}
        sx={{
          p: 2,
          borderRadius: 3,
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          mx: "auto",
          position: "relative",
          transition: "all 0.3s ease",
          overflow: "visible",
        }}
      >
        {/* NÚT CHỨC NĂNG */}
        <Box
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            display: "flex",
            gap: 1,
          }}
        >
          {/* LƯU XẾP LOẠI */}
          <Tooltip title="Lưu Xếp loại" arrow>
            <IconButton
              onClick={handleSaveAll}
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": {
                  bgcolor: "primary.light",
                  color: "white",
                },
              }}
            >
              <SaveIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {/* XUẤT EXCEL */}
          <Tooltip title="Tải xuống Excel" arrow>
            <IconButton
              onClick={handleDownload}
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": {
                  bgcolor: "primary.light",
                  color: "white",
                },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {/* LÀM MỚI */}
          <Tooltip title="Làm mới dữ liệu" arrow>
            <IconButton
              onClick={handleRefresh}
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": {
                  bgcolor: "primary.light",
                  color: "white",
                },
              }}
            >
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* HEADER */}
        <Typography
          variant="h5"
          fontWeight="bold"
          color="primary"
          gutterBottom
          sx={{
            textAlign: "center",
            width: "100%",
            display: "block",
            mt: 3,
            mb: 2,
            textTransform: "uppercase",
          }}
        >
          ĐÁNH GIÁ {selectedSemester || ""}
        </Typography>

        {/* BỘ LỌC */}
        <Stack
          direction="row"
          spacing={2}
          justifyContent="center"
          alignItems="center"
          mb={3}
        >
          {/* CHỌN LỚP */}
          <FormControl size="small" sx={{ minWidth: 60 }}>
            <InputLabel id="lop-label">Lớp</InputLabel>

            <Select
              labelId="lop-label"
              value={selectedClass || ""}
              label="Lớp"
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setLoadingMessage("Đang tải dữ liệu lớp mới...");
              }}
            >
              {classes.map((cls) => (
                <MenuItem key={cls} value={cls}>
                  {cls}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* CHỌN MÔN */}
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="monhoc-label">Môn</InputLabel>

            <Select
              labelId="monhoc-label"
              label="Môn"
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
              }}
            >
              <MenuItem value="Tin học">Tin học</MenuItem>
              <MenuItem value="Công nghệ">Công nghệ</MenuItem>
            </Select>
          </FormControl>

          {/* HIỆN / ẨN TUẦN */}
          <FormControlLabel
            control={
              <Checkbox
                checked={showWeeks}
                onChange={(e) => setShowWeeks(e.target.checked)}
              />
            }
            label={showWeeks ? "Ẩn tuần" : "Hiện tuần"}
          />
        </Stack>

        {/* BẢNG TỔNG HỢP */}
        <BangTongHopDGTX
          showWeeks={showWeeks}
          selectedSemester={selectedSemester}
          hocKyMap={hocKyMap}
          students={students}
          setStudents={setStudents}
          namHocKey={namHocKey}
          selectedClass={selectedClass}
          selectedSubject={selectedSubject}
          setDgtxMucDatForClass={setDgtxMucDatForClass}
        />
      </Card>

      {/* SNACKBAR */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() =>
          setSnackbar((prev) => ({
            ...prev,
            open: false,
          }))
        }
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          onClose={() =>
            setSnackbar((prev) => ({
              ...prev,
              open: false,
            }))
          }
          severity={snackbar.severity}
          sx={{
            width: "100%",
            ...snackbarStyleMap[snackbar.severity],
            "& .MuiAlert-icon": {
              color: "#fff",
            },
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
