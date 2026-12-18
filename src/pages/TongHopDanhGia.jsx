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
import {
  doc,
  getDoc,
  getDocs,
  collection,
} from "firebase/firestore";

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
  const { config, setConfig } = useContext(ConfigContext);

  // 🔹 Context lưu Mức đạt ĐGTX để tái sử dụng ở NhapdiemKTDK
  const { setDgtxMucDatForClass } = useContext(StudentKTDKContext);

  // 🔹 Dùng chung danh sách lớp + lớp đang chọn
  const {
    classes,
    selectedClass,
    setSelectedClass,
  } = useSelectedClass();

  const namHocKey = (config?.namHoc || "2026-2027").replace(/-/g, "_");
  const selectedSemester = config.hocKy || "Giữa kỳ I";

  // ================= CLASS / DATA =================
  const [students, setStudents] = useState([]);

  // ================= SUBJECT =================
  const [selectedSubject, setSelectedSubject] = useState("");

  // ================= FLAGS =================
  const [showWeeks, setShowWeeks] = useState(true);

  // ================= LOADING & SNACKBAR =================
  const [, setLoadingMessage] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success", // success | error | warning | info
  });

  const [selectedWeek, setSelectedWeek] = useState(null); // ban đầu null

  // Tính điểm trung bình từ tuần đến tuần, bỏ qua ô trống
  function tinhDiemTrungBinhTheoKhoang(statusByWeek, from, to) {
    const diemMap = { T: 3, H: 2, C: 1 };

    let tong = 0;
    let dem = 0;

    const toShort = (statusStr) =>
      statusStr === "Hoàn thành tốt" ? "T" :
      statusStr === "Hoàn thành" ? "H" :
      statusStr === "Chưa hoàn thành" ? "C" :
      ["T", "H", "C"].includes(statusStr) ? statusStr :
      "";

    for (let i = from; i <= to; i++) {
      const weekId = `tuan_${i}`;
      const raw = statusByWeek?.[weekId];

      if (!raw || typeof raw !== "object") continue;

      // Lấy đánh giá của 6 nhánh
      const danhGia = [
        raw.hs,         // Nhận xét
        raw.gv,         // Bài tập
        raw.KTBC_diem,  // Kiểm tra bài cũ
        raw.PHT_diem,   // Phiếu học tập
        raw.GAME_diem,  // Trò chơi
        raw.DT_diem,    // Đấu trường
      ];

      // Quy đổi T/H/C thành điểm
      const diemTuan = danhGia
        .map((value) => {
          const short = toShort(value || "");
          return short ? diemMap[short] : null;
        })
        .filter((value) => value !== null);

      // Trung bình các nhánh có dữ liệu trong tuần
      if (diemTuan.length > 0) {
        tong += diemTuan.reduce((sum, diem) => sum + diem, 0) / diemTuan.length;
        dem++;
      }
    }

    // Trung bình các tuần có dữ liệu
    const diemTB = dem > 0 ? tong / dem : null;

    return { diemTB };
  }

  // ================= QUY ĐỔI TRẠNG THÁI GAME / ĐẤU TRƯỜNG =================
  const quyDoiTrangThai = (status) => {
    const value = String(status || "").trim();

    if (value === "Hoàn thành tốt") return "T";
    if (value === "Hoàn thành") return "H";
    if (value === "Chưa hoàn thành") return "C";

    return "";
  };

  // Đánh giá học sinh
  function danhGiaHocSinh(student, from, to) {
    const { diemTB } = tinhDiemTrungBinhTheoKhoang(
      student.statusByWeek,
      from,
      to
    );

    if (diemTB === null) {
      return { xepLoai: "" };
    }

    let xepLoai;
    if (diemTB >= 2.5) {
      xepLoai = "T";
    } else if (diemTB >= 1.5) {
      xepLoai = "H";
    } else {
      xepLoai = "C";
    }

    return { xepLoai };
  }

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

  // --- Khi load config ---
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, "CONFIG", "config");
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setConfig(data);
          setSelectedWeek(data.tuan || 1);
          setSelectedSubject(prev => prev || data.mon || "Tin học");
        } else {
          setSelectedWeek(1);
          setSelectedClass("");
          setSelectedSubject("Tin học");
        }
      } catch (err) {
        console.error("❌ Lỗi khi tải cấu hình:", err);
        setSelectedWeek(1);
        setSelectedClass("");
        setSelectedSubject("Tin học");
      }
    };

    fetchConfig();
  }, [setConfig, setSelectedClass]);

  const hocKyMap = {
    "Giữa kỳ I": { from: 1, to: 9 },
    "Cuối kỳ I": { from: 10, to: 18 },
    "Giữa kỳ II": { from: 19, to: 27 },
    "Cuối năm": { from: 28, to: 35 },
  };

  const fetchStudents = createFetchStudents({
    selectedClass,
    selectedSubject,
    setLoadingMessage,
    selectedSemester,
    config,
    studentData,
    setStudents,
    setDgtxMucDatForClass,
    namHocKey,
    db,
    hocKyMap,
    quyDoiTrangThai,
    danhGiaHocSinh,
    setStudentData,
  });

  const recalcMucDat = () => {
    setStudents(prev =>
      prev.map(s => {
        const gv = s.dgtx_gv?.trim();
        const hs = s.xepLoai?.trim();
        const mucDat = gv ? gv : hs;

        return {
          ...s,
          dgtx: mucDat || "",
        };
      })
    );
  };

  useEffect(() => {
    if (!selectedClass || !selectedSubject) return;
    fetchStudents();
  }, [selectedClass, selectedSubject, selectedSemester]);

  const handleDownload = async () => {
    try {
      const { from: weekFrom, to: weekTo } = hocKyMap[selectedSemester] || { from: 1, to: 9 };
      exportEvaluationToExcelFromTable(students, selectedClass, weekFrom, weekTo);
    } catch (error) {
      console.error("❌ Lỗi khi xuất Excel:", error);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#e3f2fd", pt: 3 }}>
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
        {/* 🔹 Nút chức năng */}
        <Box sx={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 1 }}>
          <Tooltip title="Lưu Xếp loại" arrow>
            <IconButton
              onClick={handleSaveAll}
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": { bgcolor: "primary.light", color: "white" },
              }}
            >
              <SaveIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Tải xuống Excel" arrow>
            <IconButton
              onClick={handleDownload}
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": { bgcolor: "primary.light", color: "white" },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Làm mới dữ liệu" arrow>
            <IconButton
              onClick={() => {
                fetchStudents({ forceReload: true });
                recalcMucDat();
              }}
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": { bgcolor: "primary.light", color: "white" },
              }}
            >
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* ===== Header ===== */}
        <Typography
          variant="h5"
          fontWeight="bold"
          color="primary"
          gutterBottom
          sx={{ textAlign: "center", width: "100%", display: "block", mt: 3, mb: 2, textTransform: "uppercase" }}
        >
          ĐÁNH GIÁ {selectedSemester ? `${selectedSemester}` : ""}
        </Typography>

        {/* 🔹 Hàng chọn lớp và bộ lọc */}
        <Stack direction="row" spacing={2} justifyContent="center" alignItems="center" mb={3}>
          {/* Lớp */}
          <FormControl size="small" sx={{ minWidth: 60 }}>
            <InputLabel id="lop-label">Lớp</InputLabel>
            <Select
              labelId="lop-label"
              value={selectedClass}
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

          {/* Dropdown chọn môn học */}
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="monhoc-label">Môn</InputLabel>
            <Select
              labelId="monhoc-label"
              label="Môn"
              value={selectedSubject}
              onChange={(e) => {
                const value = e.target.value;
                setSelectedSubject(value);
                fetchStudents(); // ✅ Đã sửa gọi đúng tên hàm tải dữ liệu
              }}
            >
              <MenuItem value="Tin học">Tin học</MenuItem>
              <MenuItem value="Công nghệ">Công nghệ</MenuItem>
            </Select>
          </FormControl>

          <FormControlLabel
            control={<Checkbox checked={showWeeks} onChange={(e) => setShowWeeks(e.target.checked)} />}
            label={showWeeks ? "Ẩn tuần" : "Hiện tuần"}
          />
        </Stack>

        {/* --- Bảng dữ liệu --- */}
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

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%", boxShadow: 3, borderRadius: 2, fontSize: "0.9rem" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}