import React, { useState, useEffect, useContext, useRef } from "react";

// ================= MUI =================
import {
  Box,
  Typography,
  Card,
  Alert,
  Stack,
  Snackbar,
  IconButton,
} from "@mui/material";

// ================= FIREBASE =================
import {
  doc,
  getDoc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";

// ================= ICONS =================
import CloseIcon from "@mui/icons-material/Close";

import SettingsIcon from "@mui/icons-material/Settings";

// ================= ROUTER =================
import { useNavigate } from "react-router-dom";

// ================= CONTEXT =================
import { ConfigContext } from "../context/ConfigContext";
import { StudentContext } from "../context/StudentContext";
import { useSelectedClass } from "../context/SelectedClassContext";

// ================= COMPONENTS =================
import CreateDataConfirmDialog from "../dialog/CreateDataConfirmDialog";
import BackupPage from "./BackupPage";
import RestorePage from "./RestorePage";

import ConfigSettingsGrid from "../components/ConfigSettingsGrid";


// ================= STATE =================
export default function QuanTri() {
  // ================= CONTEXT =================
  const { config, setConfig } = useContext(ConfigContext);
  const { classData, setClassData } = useContext(StudentContext);
  const { studentData, setStudentData } = useContext(StudentContext);

  // ================= ROUTER =================
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState("admin"); 
// "admin" | "backup"


  // ================= DIALOG STATE =================
  const [openBackupDialog, setOpenBackupDialog] = useState(false);
  const [openRestoreDialog, setOpenRestoreDialog] = useState(false);
  const [openChangePw, setOpenChangePw] = useState(false);
  const [openCreateDataDialog, setOpenCreateDataDialog] = useState(false);

  // ================= CLASS / DATA =================
  const {
    classes,
    selectedClass: contextSelectedClass,
    setSelectedClass: setContextSelectedClass,
  } = useSelectedClass();

 const [selectedClass, setSelectedClass] = useState(config?.lop || "");
  const [subject, setSubject] = useState(config?.mon || "Tin học");

  // ================= SCHOOL SETTINGS =================
  const [selectedWeek, setSelectedWeek] = useState(config?.tuan || 1);
  const [selectedSemester, setSelectedSemester] = useState(
    config?.hocKy || "Giữa kỳ I"
  );
  const [selectedYear, setSelectedYear] = useState(
    config?.namHoc || "2026-2027"
  );
  // ================= PASSWORD =================
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");

  // ================= UI STATE =================
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success", // hoặc "error"
  });

  // 🔹 Khởi tạo config + danh sách lớp
  /*useEffect(() => {
    const initConfig = async () => {
      try {
        const docRef = doc(db, "CONFIG", "config");
        const docSnap = await getDoc(docRef);
        const data = docSnap.exists() ? docSnap.data() : {};

        // ⚡ Khởi tạo đầy đủ các field từ defaultConfig

        // Đồng bộ các select input
        setSelectedWeek(data.tuan || 1);
        setSelectedSemester(data.hocKy || "Giữa kỳ I");
        setSubject(data.mon || "Tin học");

        // Danh sách lớp lấy từ SelectedClassContext
        if (data.lop && classes.includes(data.lop)) {
          setSelectedClass(data.lop);
        } else if (classes.length > 0) {
          setSelectedClass(classes[0]);
        }
      } catch (err) {
        console.error("❌ Lỗi khi khởi tạo cấu hình:", err);
      }
    };
    initConfig();
  }, [classData, setClassData]);*/

  useEffect(() => {
    if (config?.namHoc) {
      setSelectedYear(config.namHoc);
    }
  }, [config?.namHoc]);

  // 🔹 Cập nhật Firestore + Context
  const updateFirestoreAndContext = async (field, value) => {
    try {
      const updateData =
        field === null && typeof value === "object"
          ? value
          : { [field]: value };

      // ConfigContext tự cập nhật state và lưu vào CONFIG/config
      await setConfig(updateData);

    } catch (err) {
      console.error("❌ Lỗi khi cập nhật cấu hình:", err);
    }
  };

  // 🔹 Các hàm thay đổi select
  const handleSemesterChange = (e) => {
    const newSemester = e.target.value;
    setSelectedSemester(newSemester);
    setConfig({ hocKy: newSemester }); // ✅ Gọi updateConfig, update cả Firestore và context
  };

  const handleYearChange = (e) => {
    const newYear = e.target.value;
    setSelectedYear(newYear);
    setConfig({ namHoc: newYear }); // ✅ cập nhật context + Firestore
  };

  const handleSubjectChange = (e) => {
    const newSubject = e.target.value;
    setSubject(newSubject);
    setConfig({ mon: newSubject });
  };

  const handleClassChange = (e) => {
    const newClass = e.target.value;

    // Cập nhật state của trang Quản trị
    setSelectedClass(newClass);

    // Cập nhật SelectedClassContext
    setContextSelectedClass(newClass);

    // Cập nhật ConfigContext và Firestore
    setConfig({ lop: newClass });
  };

  const handleWeekChange = (e) => {
    const newWeek = e.target.value;
    setSelectedWeek(newWeek);
    setConfig({ tuan: newWeek });
  };

  const handleTimeLimitChange = async (newValue) => {
    const value = Math.max(1, Number(newValue)); // đảm bảo ≥ 1
    setTimeInput(value);                          // cập nhật state local
    await setConfig({ timeLimit: value });       // cập nhật context + Firestore
  };

  const handleTracNghiemChange = (e) => {
    const value = e.target.checked;
    setIsTracNghiem(value);
    setConfig({ ...config, tracNghiem: value }); // chỉ cập nhật context
  };

  const [timeInput, setTimeInput] = useState(0);
  useEffect(() => {
    if (config.timeLimit !== undefined) {
      setTimeInput(config.timeLimit);
    }
  }, [config.timeLimit]);

  useEffect(() => {
    const docRef = doc(db, "CONFIG", "config");

    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      const data = docSnap.exists() ? docSnap.data() : {};

      const tuan = data.tuan || 1;
      const lop = data.lop || "";
      const mon = data.mon || "Tin học";
      const hocKy = data.hocKy || "Giữa kỳ I";
      const namHoc = data.namHoc || "2026-2027";

      const EXAM_TYPE_ALIASES = {
      phieuhoc: "phieuhoc",
      baitaptuan: "baitaptuan",
      kiemtrabaicu: "kiemtrabaicu",
      ontap: "ontap",
      ktdk: "ktdk",
      khobau: "khobau",
      dautruong: "dautruong",
      danhgiatuan: "danhgiatuan",
    };

    const rawExamType = data.examType || "";

    const examType = EXAM_TYPE_ALIASES[rawExamType] || "";

    const khoaHeThong = data.khoaHeThong ?? false;

      // ✅ KHÔNG overwrite – MERGE config
      setConfig(prev => ({
        ...prev,
        tuan,
        lop,
        mon,
        hocKy,
        namHoc,
        examType,
        khoaHeThong,
      }));

      // local state
      // Đồng bộ state local
      setSelectedWeek(tuan);
      setSelectedClass(lop);

      // Đồng bộ SelectedClassContext
      if (lop && classes.includes(lop)) {
        setContextSelectedClass(lop);
      }

      if (data.mon !== undefined) setSubject(mon);
      if (data.hocKy !== undefined) setSelectedSemester(hocKy);
    });

    return () => unsubscribe();
  }, [classes, setConfig, setContextSelectedClass]);
  
  return (
    <Box
      sx={{
        minHeight: "100vh",
        //background:
        //  "radial-gradient(circle at 8% 4%, rgba(59,130,246,.13), transparent 28%), radial-gradient(circle at 92% 18%, rgba(124,58,237,.10), transparent 25%), linear-gradient(145deg, #eef5ff 0%, #f7f9ff 48%, #edf3fb 100%)",
        px: { xs: 1.2, sm: 2.5, md: 3.5 },
        py: { xs: 1.5, sm: 3, md: 4 },
      }}
    >
      {activePage === "backup" ? (
        <BackupPage onClose={() => setActivePage("admin")} />
      ) : activePage === "restore" ? (
        <RestorePage onClose={() => setActivePage("admin")} />
      ) : (
        <Card
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 1000,
            mx: "auto",
            overflow: "hidden",
            borderRadius: { xs: "16px", sm: "20px" },
            border: "1px solid rgba(203,216,235,.85)",
            boxShadow: "0 22px 65px rgba(34,68,116,.12)",
            background: "#fff",
          }}
        >
          {/* ================= HEADER ================= */}
          <Box
            sx={{
              position: "relative",
              overflow: "hidden",
              px: { xs: 2, sm: 3.5 },
              py: { xs: 1.4, sm: 1.8 },
              background:
                "linear-gradient(115deg, #123f82 0%, #1769c2 48%, #438ee8 100%)",
              color: "#fff",
              "&::before": {
                content: '""',
                position: "absolute",
                width: 240,
                height: 240,
                borderRadius: "50%",
                right: 90,
                top: -180,
                background: "rgba(255,255,255,.09)",
              },
              "&::after": {
                content: '""',
                position: "absolute",
                width: 150,
                height: 150,
                borderRadius: "50%",
                right: -45,
                bottom: -110,
                background: "rgba(255,255,255,.08)",
              },
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                sx={{ position: "relative", zIndex: 1 }}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: "13px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: "rgba(255,255,255,.16)",
                    border: "1px solid rgba(255,255,255,.25)",
                    flexShrink: 0,
                  }}
                >
                  <SettingsIcon sx={{ fontSize: 23 }} />
                </Box>

                <Box>
                  <Typography
                    sx={{
                      fontSize: { xs: 16, sm: 20 },
                      fontWeight: 900,
                      letterSpacing: ".035em",
                      lineHeight: 1.3,
                      textShadow: "0 2px 8px rgba(0,0,0,.12)",
                    }}
                  >
                    QUẢN TRỊ HỆ THỐNG
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.35,
                      fontSize: { xs: 10.5, sm: 12 },
                      color: "rgba(255,255,255,.78)",
                      fontWeight: 500,
                    }}
                  >
                    Thiết lập và quản lý hoạt động dạy học
                  </Typography>
                </Box>
              </Stack>

              {/*<IconButton
                onClick={() => window.close()}
                aria-label="Đóng tab trình duyệt"
                title="Đóng tab trình duyệt"
                sx={{
                  position: "relative",
                  zIndex: 1,
                  width: 38,
                  height: 38,
                  color: "#fff",
                  bgcolor: "rgba(255,255,255,.14)",
                  border: "1px solid rgba(255,255,255,.28)",
                  backdropFilter: "blur(8px)",
                  "&:hover": {
                    bgcolor: "#fff",
                    color: "#ef4444",
                  },
                }}
              >
                <CloseIcon />
              </IconButton>*/}

            </Stack>
          </Box>

          {/* ================= MAIN GRID ================= */}
          <ConfigSettingsGrid
            selectedSemester={selectedSemester}
            handleSemesterChange={handleSemesterChange}
            selectedYear={selectedYear}
            handleYearChange={handleYearChange}
            subject={subject}
            handleSubjectChange={handleSubjectChange}
            selectedClass={selectedClass}
            handleClassChange={handleClassChange}
            classes={classes}
            selectedWeek={selectedWeek}
            handleWeekChange={handleWeekChange}
            timeInput={timeInput}
            handleTimeLimitChange={handleTimeLimitChange}
            config={config}
            updateFirestoreAndContext={updateFirestoreAndContext}
          />

          {/* ===== SNACKBAR ===== */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={4000}
            onClose={() =>
              setSnackbar((s) => ({
                ...s,
                open: false,
              }))
            }
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
          >
            <Alert severity={snackbar.severity} variant="filled">
              {snackbar.message}
            </Alert>
          </Snackbar>

          {/* ===== CREATE DATA ===== */}
          <CreateDataConfirmDialog
            open={openCreateDataDialog}
            onClose={() => setOpenCreateDataDialog(false)}
            configData={config}
          />
        </Card>
      )}
    </Box>
  );
}
