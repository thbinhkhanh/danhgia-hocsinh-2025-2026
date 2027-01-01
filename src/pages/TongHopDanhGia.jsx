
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
  LinearProgress,
  CircularProgress,
} from "@mui/material";

// ================= FIREBASE =================
import { db } from "../firebase";
import { doc, getDoc } from "firebase/firestore";

// ================= CONTEXT =================
import { StudentDataContext } from "../context/StudentDataContext";
import { ConfigContext } from "../context/ConfigContext";
import { StudentKTDKContext } from "../context/StudentKTDKContext";
import { useSelectedClass } from "../context/SelectedClassContext";

// ================= ICONS =================
import SaveIcon from "@mui/icons-material/Save";
import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";
import CalculateIcon from "@mui/icons-material/Calculate";

// ================= UTILS =================
import { exportEvaluationToExcelFromTable } from "../utils/exportExcelFromTable";
import { handleSaveAll as handleSaveAllUtil } from "../utils/saveEvaluationData";
import { createFetchStudents } from "../utils/fetchStudents";

import BangTongHopDGTX from "../components/BangTongHopDGTX";

export default function TongHopDanhGia() {
  // ================= CONTEXT =================
  const { studentData, setStudentData } = useContext(StudentDataContext);
  const { config, setConfig } = useContext(ConfigContext);

  const { setDgtxMucDatForClass } = useContext(StudentKTDKContext);

  const {
    classes,
    selectedClass,
    setSelectedClass,
  } = useSelectedClass();

  const namHocKey = (config?.namHoc || "2026-2027").replace(/-/g, "_");
  const selectedSemester = config?.hocKy || "Giữa kỳ I";

  // ================= DATA =================
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [showWeeks, setShowWeeks] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState(null);

  // ================= LOADING =================
  const [, setLoadingMessage] = useState("");

  // ================= TIẾN TRÌNH TÍNH TẤT CẢ =================
  const [calculatingAll, setCalculatingAll] = useState(false);

  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    percent: 0,
    currentClass: "",
    currentSubject: "",
    success: 0,
    error: 0,
  });

  // ================= SNACKBAR =================
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // ================= HỌC KỲ =================
  const hocKyMap = {
    "Giữa kỳ I": { from: 1, to: 9 },
    "Cuối kỳ I": { from: 10, to: 18 },
    "Giữa kỳ II": { from: 19, to: 27 },
    "Cuối năm": { from: 28, to: 35 },
  };

  // ================= TÍNH ĐIỂM TRUNG BÌNH =================
  function tinhDiemTrungBinhTheoKhoang(statusByWeek, from, to) {
    const diemMap = { T: 3, H: 2, C: 1 };

    let tong = 0;
    let dem = 0;

    const toShort = (statusStr) =>
      statusStr === "Hoàn thành tốt"
        ? "T"
        : statusStr === "Hoàn thành"
        ? "H"
        : statusStr === "Chưa hoàn thành"
        ? "C"
        : ["T", "H", "C"].includes(statusStr)
        ? statusStr
        : "";

    for (let i = from; i <= to; i++) {
      const weekId = `tuan_${i}`;
      const raw = statusByWeek?.[weekId];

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
          const short = toShort(value || "");
          return short ? diemMap[short] : null;
        })
        .filter((value) => value !== null);

      if (diemTuan.length > 0) {
        tong +=
          diemTuan.reduce((sum, diem) => sum + diem, 0) /
          diemTuan.length;
        dem++;
      }
    }

    const diemTB = dem > 0 ? tong / dem : null;

    return { diemTB };
  }

  // ================= QUY ĐỔI TRẠNG THÁI =================
  const quyDoiTrangThai = (status) => {
    const value = String(status || "").trim();

    if (value === "Hoàn thành tốt") return "T";
    if (value === "Hoàn thành") return "H";
    if (value === "Chưa hoàn thành") return "C";

    return "";
  };

  // ================= ĐÁNH GIÁ HỌC SINH =================
  function danhGiaHocSinh(student, from, to) {
    const { diemTB } = tinhDiemTrungBinhTheoKhoang(
      student.statusByWeek,
      from,
      to
    );

    if (diemTB === null) return { xepLoai: "" };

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

  // ================= LƯU THỦ CÔNG =================
  const handleSaveAll = async () => {
    if (calculatingAll) return;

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

  // ================= LOAD CONFIG =================
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, "CONFIG", "config");
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();

          setConfig(data);
          setSelectedWeek(data.tuan || 1);
          setSelectedSubject((prev) => prev || data.mon || "Tin học");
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

  // ================= FETCH STUDENTS =================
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

  // ================= LÀM MỚI DỮ LIỆU =================
  const handleRefresh = async () => {
    if (!selectedClass || !selectedSubject || calculatingAll) return;

    try {
      await fetchStudents({ forceReload: true });

      setSnackbar({
        open: true,
        message: "Đã làm mới dữ liệu",
        severity: "success",
      });
    } catch (err) {
      console.error("❌ Lỗi làm mới dữ liệu:", err);

      setSnackbar({
        open: true,
        message: "Lỗi làm mới dữ liệu. Vui lòng thử lại!",
        severity: "error",
      });
    }
  };

  // ================= TÍNH TẤT CẢ LỚP/MÔN =================
  const handleCalculateAll = async () => {
    if (calculatingAll) return;

    if (!classes || classes.length === 0) {
      setSnackbar({
        open: true,
        message: "Không có danh sách lớp để tính!",
        severity: "warning",
      });
      return;
    }

    if (!hocKyMap[selectedSemester]) {
      setSnackbar({
        open: true,
        message: "Học kỳ không hợp lệ!",
        severity: "warning",
      });
      return;
    }

    const subjects = ["Tin học", "Công nghệ"];
    const total = classes.length * subjects.length;

    let successCount = 0;
    let errorCount = 0;

    setCalculatingAll(true);

    setProgress({
      current: 0,
      total,
      percent: 0,
      currentClass: "",
      currentSubject: "",
      success: 0,
      error: 0,
    });

    try {
      let current = 0;

      for (const className of classes) {
        for (const subject of subjects) {
          current++;

          // Hiển thị lớp và môn đang được xử lý
          setProgress((prev) => ({
            ...prev,
            current,
            total,
            percent: Math.round((current / total) * 100),
            currentClass: className,
            currentSubject: subject,
            success: successCount,
            error: errorCount,
          }));

          try {
            // Chỉ đọc Firestore và cập nhật cache.
            // Không gọi hàm lưu Firestore.
            await fetchStudents({
              forceReload: true,
              classOverride: className,
              subjectOverride: subject,
              updateUI: false,
            });

            successCount++;
          } catch (err) {
            console.error(
              `❌ Lỗi tính lớp ${className}, môn ${subject}:`,
              err
            );

            errorCount++;
          }

          // Cập nhật số liệu sau khi hoàn thành từng lượt
          setProgress((prev) => ({
            ...prev,
            success: successCount,
            error: errorCount,
          }));
        }
      }

      setProgress((prev) => ({
        ...prev,
        current: total,
        total,
        percent: 100,
        success: successCount,
        error: errorCount,
        currentClass: "",
        currentSubject: "",
      }));

      setSnackbar({
        open: true,
        message: "Hoàn tất tính mức đạt. Cache đã cập nhật.",
        severity: "success",
      });
    } catch (err) {
      console.error("❌ Lỗi tính mức đạt tất cả:", err);

      setSnackbar({
        open: true,
        message: "❌ Không thể tính mức đạt tất cả lớp/môn!",
        severity: "error",
      });
    } finally {
      setCalculatingAll(false);
    }
  };

  // ================= TỰ ĐỘNG TẢI DỮ LIỆU =================
  useEffect(() => {
    if (!selectedClass || !selectedSubject) return;

    fetchStudents();
  }, [selectedClass, selectedSubject, selectedSemester]);

  // ================= XUẤT EXCEL =================
  const handleDownload = async () => {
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
      console.error("❌ Lỗi khi xuất Excel:", error);
    }
  };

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

  // ================= GIAO DIỆN =================
  return (
    <Box
      sx={{
        minHeight: "100vh",
        //backgroundColor: "#e3f2fd",
        pt: -2,
      }}
    >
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
        {/* ================= NÚT CHỨC NĂNG ================= */}
        <Box
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            display: "flex",
            gap: 1,
          }}
        >
          <Tooltip title="Lưu Xếp loại" arrow>
            <span>
              <IconButton
                onClick={handleSaveAll}
                disabled={calculatingAll}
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
            </span>
          </Tooltip>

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

          <Tooltip title="Làm mới dữ liệu" arrow>
            <span>
              <IconButton
                onClick={handleRefresh}
                disabled={calculatingAll}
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
            </span>
          </Tooltip>

          <Tooltip
            title="Tính mức đạt tất cả lớp/môn"
            arrow
          >
            <span>
              <IconButton
                onClick={handleCalculateAll}
                disabled={calculatingAll}
                sx={{
                  color: "#2e7d32",
                  bgcolor: "white",
                  boxShadow: 2,
                  "&:hover": {
                    bgcolor: "#e8f5e9",
                  },
                }}
              >
                {calculatingAll ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <CalculateIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {/* ================= HEADER ================= */}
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
          ĐÁNH GIÁ {selectedSemester ? `${selectedSemester}` : ""}
        </Typography>

        {/* ================= TIẾN TRÌNH TÍNH TẤT CẢ ================= */}
        {calculatingAll && (
          <Box
            sx={{
              mt: 1,
              mb: 1,
              p: 1,
              width: "25%",
              mx: "auto",
              borderRadius: 1.5,
              bgcolor: "background.paper",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Stack spacing={0.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography fontSize={12} fontWeight={600}>
                  Đang tính mức đạt tất cả lớp/môn
                </Typography>

                <Typography fontSize={12} fontWeight={700} color="primary.main">
                  {progress.percent}%
                </Typography>
              </Stack>

              <LinearProgress
                variant="determinate"
                value={progress.percent}
                sx={{ height: 5, borderRadius: 5 }}
              />

              <Stack direction="row" justifyContent="space-between">
                <Typography fontSize={11} color="text.secondary">
                  Tiến độ: {progress.current}/{progress.total}
                </Typography>

                <Typography fontSize={11} color="success.main">
                  Thành công: {progress.success}
                </Typography>

                <Typography fontSize={11} color="error.main">
                  Lỗi: {progress.error}
                </Typography>
              </Stack>

              {progress.currentClass && (
                <Typography fontSize={11} color="text.secondary">
                  Đang xử lý: Lớp {progress.currentClass} – {progress.currentSubject}
                </Typography>
              )}
            </Stack>
          </Box>
        )}

        {/* ================= CHỌN LỚP VÀ BỘ LỌC ================= */}
        <Stack
          direction="row"
          spacing={2}
          justifyContent="center"
          alignItems="center"
          mb={3}
        >
          <FormControl size="small" sx={{ minWidth: 60 }}>
            <InputLabel id="lop-label">Lớp</InputLabel>

            <Select
              labelId="lop-label"
              value={selectedClass}
              label="Lớp"
              disabled={calculatingAll}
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

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="monhoc-label">Môn</InputLabel>

            <Select
              labelId="monhoc-label"
              label="Môn"
              value={selectedSubject}
              disabled={calculatingAll}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
              }}
            >
              <MenuItem value="Tin học">Tin học</MenuItem>
              <MenuItem value="Công nghệ">Công nghệ</MenuItem>
            </Select>
          </FormControl>

          <FormControlLabel
            control={
              <Checkbox
                checked={showWeeks}
                disabled={calculatingAll}
                onChange={(e) => setShowWeeks(e.target.checked)}
              />
            }
            label={showWeeks ? "Ẩn tuần" : "Hiện tuần"}
          />
        </Stack>

        {/* ================= BẢNG DỮ LIỆU ================= */}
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

      {/* ================= SNACKBAR ================= */}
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
