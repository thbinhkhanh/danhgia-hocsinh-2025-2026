
import React, { useState, useEffect, useContext, useRef } from "react";

import {
  Box,
  Typography,
  MenuItem,
  Select,
  Grid,
  Paper,
  IconButton,
  FormControl,
  InputLabel,
  useTheme,
  useMediaQuery,
} from "@mui/material";

import { db } from "../firebase";

import {
  doc,
  getDoc,
  getDocs,
  collection,
  updateDoc,
  setDoc,
  onSnapshot,
} from "firebase/firestore";

import { StudentContext } from "../context/StudentContext";
import { ConfigContext } from "../context/ConfigContext";
import { useSelectedClass } from "../context/SelectedClassContext";

import { useNavigate } from "react-router-dom";

import Draggable from "react-draggable";

import CloseIcon from "@mui/icons-material/Close";

import DoneDialog from "../dialog/StatusResultDialogHS";
import StudentStatusDialog from "../dialog/StudentStatusDialog";
import SystemLockedDialog from "../dialog/SystemLockedDialog";

import { createHandleRecentStudentClick } from "../utils/handleRecentStudentClick";
import { createHandleClassStudentClick } from "../utils/handleClassStudentClick";

import RecentStudentsSection from "../components/RecentStudentsSection";
import AllStudentsSection from "../components/AllStudentsSection";

export default function HocSinh() {
  const navigate = useNavigate();

  // ================= STUDENT CONTEXT =================
  const {
    studentData,
    setStudentData,
  } = useContext(StudentContext);

  // ================= CONFIG CONTEXT =================
  const { config } = useContext(ConfigContext);

  const namHocKey = (config?.namHoc || "2026-2027").replace(/-/g, "_");

  // ================= CLASS STATE =================
  // ================= CLASS STATE =================
  const {
    classes,
  } = useSelectedClass();

  // Lớp riêng của trang HocSinh
  const [selectedClass, setSelectedClass] = useState("");

  const [students, setStudents] = useState([]);

  // ================= STUDENT STATE =================
  const [expandedStudent, setExpandedStudent] = useState(null);
  const [studentStatus, setStudentStatus] = useState({});
  const [recentStudents, setRecentStudents] = useState([]);

  // ================= WEEK / PROGRESS =================
  const [selectedWeek, setSelectedWeek] = useState(1);

  // ================= SYSTEM STATE =================
  const [openSystemLocked, setOpenSystemLocked] = useState(false);
  const choXemDiem = config?.choXemDiem;

  // ================= UI STATE =================
  const [saving, setSaving] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // ================= DONE DIALOG =================
  const [openDoneDialog, setOpenDoneDialog] = useState(false);
  const [doneMessage, setDoneMessage] = useState("");
  const [doneStudent, setDoneStudent] = useState(null);

  // ================= LƯU HỌC SINH GẦN ĐÂY =================
  const saveRecentStudent = (student) => {
    if (!config?.hienThiTenGanDay || !selectedClass) return;

    const key = `recent_${selectedClass}`;

    const updated = [
      student,
      ...recentStudents.filter(
        (s) => s.maDinhDanh !== student.maDinhDanh
      ),
    ].slice(0, 10);

    localStorage.setItem(key, JSON.stringify(updated));
    setRecentStudents(updated);
  };

  // ================= MỞ TRANG THEO examType =================
  const openExamGame = (student) => {
    const examType = String(config?.examType || "")
      .trim()
      .toLowerCase();

    const routeMap = {
      phieuhoc: "/phieuhoctap",
      khobau: "/tracnghiem-game",
      dautruong: "/tracnghiem-dau-truong",
    };

    const targetPath = routeMap[examType];

    if (!targetPath) return false;

    saveRecentStudent(student);

    navigate(targetPath, {
      state: {
        studentId: student.maDinhDanh || "",
        fullname: student.hoVaTen || "",
        lop: selectedClass || "",
        selectedWeek: selectedWeek || config?.tuan || 1,
        mon: config?.mon || "Tin học",
        examType,
      },
    });

    return true;
  };

  // ================= TẢI CONFIG =================
  useEffect(() => {
    const configRef = doc(db, "CONFIG", "config");

    const unsubscribe = onSnapshot(
      configRef,
      (docSnap) => {
        if (!docSnap.exists()) return;

        const data = docSnap.data();

        const lopFromConfig =
          typeof data.lop === "string"
            ? data.lop.trim()
            : "";

        // CONFIG thay đổi thì HocSinh nhận lớp mới
        if (lopFromConfig) {
          setSelectedClass(lopFromConfig);
        }

        // Đồng bộ tuần từ CONFIG
        setSelectedWeek(data.tuan || 1);
      },
      (error) => {
        console.error("❌ Lỗi lắng nghe CONFIG/config:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  // ================= ĐỒNG BỘ TUẦN TỪ CONFIG =================
  useEffect(() => {
    if (config?.tuan) {
      setSelectedWeek(config.tuan);
    }
  }, [config?.tuan]);

  // ================= CHỌN LỚP =================
  const handleClassChange = (e) => {
    const newClass = e.target.value;
    setSelectedClass(newClass);
  };

  // ================= TẢI HỌC SINH GẦN ĐÂY =================
  useEffect(() => {
    if (!selectedClass) return;

    const key = `recent_${selectedClass}`;

    let stored = [];

    try {
      stored = JSON.parse(localStorage.getItem(key) || "[]");
    } catch (err) {
      console.error("❌ Lỗi đọc học sinh gần đây:", err);
    }

    setRecentStudents(stored);
  }, [selectedClass, students]);

  // ================= TẢI DANH SÁCH HỌC SINH =================
  
  useEffect(() => {
    if (!selectedClass) {
      setStudents([]);
      return;
    }

    let cancelled = false;

    const fetchStudents = async () => {
      try {
        const classKey = selectedClass.replace(/\./g, "_");

        // Hiển thị cache trước nếu có
        const cached = studentData?.[namHocKey]?.[classKey];

        if (cached?.length > 0) {
          setStudents(cached);
        } else {
          setStudents([]);
        }

        // Luôn đọc Firestore để cập nhật tên mới nhất
        const snapshot = await getDocs(
          collection(db, `DATA_${namHocKey}`, classKey, "HOCSINH")
        );

        if (cancelled) return;

        let studentList = snapshot.docs.map((docSnap) => ({
          maDinhDanh: docSnap.id,
          hoVaTen: docSnap.data().hoVaTen || "",
        }));

        studentList.sort((a, b) => {
          const nameA = a.hoVaTen.trim().split(/\s+/).slice(-1)[0] || "";
          const nameB = b.hoVaTen.trim().split(/\s+/).slice(-1)[0] || "";

          return nameA.localeCompare(nameB, "vi");
        });

        studentList = studentList.map((student, index) => ({
          ...student,
          stt: index + 1,
        }));

        setStudents(studentList);

        // Lưu đúng theo năm học và lớp
        setStudentData((prev) => ({
          ...prev,
          [namHocKey]: {
            ...(prev[namHocKey] || {}),
            [classKey]: studentList,
          },
        }));
      } catch (err) {
        if (cancelled) return;

        console.error(
          `Lỗi khi lấy học sinh lớp "${selectedClass}":`,
          err
        );

        setStudents([]);
      }
    };

    fetchStudents();

    return () => {
      cancelled = true;
    };
  }, [selectedClass, namHocKey]);

  useEffect(() => {
    if (!students.length || !recentStudents.length) return;

    const studentMap = new Map(
      students.map((s) => [s.maDinhDanh, s])
    );

    const updated = recentStudents
      .map((s) => studentMap.get(s.maDinhDanh))
      .filter(Boolean);

    setRecentStudents(updated);

    localStorage.setItem(
      `recent_${selectedClass}`,
      JSON.stringify(updated)
    );
  }, [students, selectedClass]);


  // ================= TẢI TRẠNG THÁI TUẦN =================
  useEffect(() => {
    if (!selectedClass || !selectedWeek || students.length === 0) return;

    const fetchWeekStatus = async () => {
      try {
        const classKey = selectedClass.replace(/\./g, "_");

        const subjectKey =
          config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

        const statusMap = {};

        for (const student of students) {
          const hsRef = doc(
            db,
            `DATA_${namHocKey}`,
            classKey,
            "HOCSINH",
            student.maDinhDanh
          );

          const hsSnap = await getDoc(hsRef);

          if (hsSnap.exists()) {
            const data = hsSnap.data();

            const currentWeekData =
              data?.[subjectKey]?.dgtx?.[`tuan_${selectedWeek}`] || {};

            statusMap[student.maDinhDanh] =
              currentWeekData.status || "";
          } else {
            statusMap[student.maDinhDanh] = "";
          }
        }

        setStudentStatus(statusMap);
      } catch (err) {
        console.error("❌ Lỗi khi lấy status từ DATA:", err);
        setStudentStatus({});
      }
    };

    fetchWeekStatus();
  }, [selectedClass, selectedWeek, config?.mon, students, namHocKey]);

  // ================= CHIA CỘT HỌC SINH =================
  const getColumns = () => {
    const cols = [[], [], [], [], []];

    students.forEach((student, idx) => {
      const colIndex = Math.floor(idx / 7) % 5;
      cols[colIndex].push(student);
    });

    return cols;
  };

  const columns = getColumns();

  // ================= LƯU TRẠNG THÁI HỌC SINH =================
  const saveStudentStatus = async (studentId, hoVaTen, status) => {
    if (!selectedWeek || !selectedClass) return;

    try {
      setSaving(true);

      const classKey = selectedClass.replace(/\./g, "_");

      const subjectKey =
        config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

      const hsRef = doc(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH",
        studentId
      );

      const tuanField =
        `${subjectKey}.dgtx.tuan_${selectedWeek}.status`;

      await updateDoc(hsRef, {
        [tuanField]: status,
      }).catch(async (err) => {
        if (err.code === "not-found") {
          await setDoc(
            hsRef,
            {
              [subjectKey]: {
                dgtx: {
                  [`tuan_${selectedWeek}`]: {
                    status,
                  },
                },
              },
            },
            { merge: true }
          );
        } else {
          throw err;
        }
      });
    } catch (err) {
      console.error(
        "❌ Lỗi khi lưu trạng thái học sinh vào DATA:",
        err
      );
    } finally {
      setSaving(false);
    }
  };

  // ================= THAY ĐỔI TRẠNG THÁI =================
  const handleStatusChange = (maDinhDanh, hoVaTen, status) => {
    const currentStatus = studentStatus[maDinhDanh] || "";
    const newStatus = currentStatus === status ? "" : status;

    setStudentStatus((prev) => ({
      ...prev,
      [maDinhDanh]: newStatus,
    }));

    saveStudentStatus(maDinhDanh, hoVaTen, newStatus);

    setExpandedStudent((prev) =>
      prev?.maDinhDanh === maDinhDanh
        ? { ...prev, status: newStatus }
        : prev
    );
  };

  // ================= DRAGGABLE DIALOG =================
  const dialogNodeRef = useRef(null);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  function PaperComponent(props) {
    if (isMobile) {
      return <Paper {...props} />;
    }

    return (
      <Draggable
        nodeRef={dialogNodeRef}
        handle="#draggable-dialog-title"
        cancel={'[class*="MuiDialogContent-root"]'}
      >
        <Paper ref={dialogNodeRef} {...props} />
      </Draggable>
    );
  }

  // ================= CHUYỂN ĐIỂM =================
  const convertPercentToScore = (percent) => {
    if (percent === undefined || percent === null) return "?";

    const raw = percent / 10;
    const decimal = raw % 1;

    let rounded;

    if (decimal < 0.25) {
      rounded = Math.floor(raw);
    } else if (decimal < 0.75) {
      rounded = Math.floor(raw) + 0.5;
    } else {
      rounded = Math.ceil(raw);
    }

    return rounded;
  };

  // ================= XÁC ĐỊNH CHẾ ĐỘ =================
  const getMode = (config) => {
    const examType = String(
      config?.loaiKiemTra || config?.examType || ""
    )
      .trim()
      .toLowerCase();

    switch (examType) {
      case "phieuhoc":
        return "phieuhoc";

      case "baitaptuan":
        return "baitaptuan";

      case "kiemtrabaicu":
        return "kiemtrabaicu";

      case "ontap":
        return "ontap";

      case "ktdk":
        return "ktdk";

      case "khobau":
        return "khobau";

      case "dautruong":
        return "dautruong";

      case "danhgiatuan":
        return "danhgiatuan";

      default:
        return "normal";
    }
  };

  // ================= TIÊU ĐỀ TRANG =================
  const getPageTitle = () => {
    const cfg = config || {};
    const mode = getMode(cfg);

    switch (mode) {
      case "khobau":
        return cfg.tuan
          ? `ĐI TÌM KHO BÁU - TUẦN ${cfg.tuan}`
          : "ĐI TÌM KHO BÁU";

      case "dautruong":
        return cfg.tuan
          ? `ĐẤU TRƯỜNG KIẾN THỨC - TUẦN ${cfg.tuan}`
          : "ĐẤU TRƯỜNG KIẾN THỨC";

      case "baitaptuan":
        return `BÀI TẬP - TUẦN ${cfg.tuan || ""}`;

      case "danhgiatuan":
        return `TỰ ĐÁNH GIÁ - TUẦN ${cfg.tuan || ""}`;

      case "phieuhoc":
        return `PHIẾU HỌC TẬP - TUẦN ${cfg.tuan || ""}`;

      case "kiemtrabaicu":
        return `KIỂM TRA BÀI CŨ - TUẦN ${cfg.tuan || ""}`;

      case "ontap":
        return `ÔN TẬP - ${(cfg.hocKy || "").toUpperCase()}`;

      case "ktdk":
        return `KTĐK - ${(cfg.hocKy || "").toUpperCase()}`;

      default:
        return "ĐÁNH GIÁ HỌC SINH";
    }
  };

  // ================= CLICK HỌC SINH GẦN ĐÂY =================
  const handleRecentStudentClick = createHandleRecentStudentClick({
    config,
    setOpenSystemLocked,
    selectedClass,
    openExamGame,
    db,
    namHocKey,
    getMode,
    selectedWeek,
    setDoneMessage,
    setOpenDoneDialog,
    setDoneStudent,
    navigate,
    setExpandedStudent,
    saveRecentStudent,
  });

  // ================= CLICK HỌC SINH TOÀN LỚP =================
  const handleClassStudentClick = createHandleClassStudentClick({
    config,
    setOpenSystemLocked,
    selectedClass,
    openExamGame,
    getMode,
    selectedWeek,
    setDoneMessage,
    setOpenDoneDialog,
    db,
    namHocKey,
    setDoneStudent,
    navigate,
    saveRecentStudent,
    setExpandedStudent,
    setStudentStatus,
  });

  // ================= GIAO DIỆN =================
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        //background: "linear-gradient(to bottom, #e3f2fd, #bbdefb)",
        pt: -2,
        px: 3,
      }}
    >
      <Paper
        elevation={6}
        sx={{
          p: 4,
          borderRadius: 3,
          width: "100%",
          maxWidth: 1420,
          bgcolor: "white",
          minHeight: 650,
          position: "relative",
        }}
      >
        {/*<IconButton
          onClick={() => window.close()}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: "#64748b",
            backgroundColor: "#f1f5f9",
            "&:hover": {
              backgroundColor: "#e2e8f0",
              color: "#ef4444",
            },
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            zIndex: 10,
          }}
        >
          <CloseIcon />
        </IconButton>*/}

        {/* TIÊU ĐỀ */}
        <Box sx={{ textAlign: "center", mb: -1 }}>
          <Typography
            variant="h5"
            fontWeight="bold"
            sx={{
              color: "#1976d2",
              display: "inline-block",
              pb: 1,
            }}
          >
            {getPageTitle()}
          </Typography>
        </Box>

        {/* CHỌN LỚP */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: 2,
            mt: 2,
            mb: 4,
          }}
        >
          <FormControl size="small" sx={{ minWidth: 100 }}>
            <InputLabel>Lớp</InputLabel>

            <Select
              value={selectedClass || ""}
              onChange={handleClassChange}
              label="Lớp"
            >
              {classes.map((cls) => (
                <MenuItem key={cls} value={cls}>
                  {cls}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* ================= HỌC SINH GẦN ĐÂY ================= */}
        <RecentStudentsSection
          config={config}
          recentStudents={recentStudents}
          showAll={showAll}
          handleRecentStudentClick={handleRecentStudentClick}
          selectedClass={selectedClass}
          setShowAll={setShowAll}
        />

        <AllStudentsSection
          config={config}
          recentStudents={recentStudents}
          showAll={showAll}
          columns={columns}
          handleClassStudentClick={handleClassStudentClick}
          setShowAll={setShowAll}
        />
      </Paper>

      {/* ================= DIALOG ĐÁNH GIÁ HỌC SINH ================= */}
      <StudentStatusDialog
        expandedStudent={expandedStudent}
        setExpandedStudent={setExpandedStudent}
        studentStatus={studentStatus}
        handleStatusChange={handleStatusChange}
        saving={saving}
        PaperComponent={PaperComponent}
      />

      {/* ================= DIALOG ĐÃ LÀM BÀI ================= */}
      <DoneDialog
        open={openDoneDialog}
        onClose={() => setOpenDoneDialog(false)}
        doneStudent={doneStudent}
        config={config}
        choXemDiem={choXemDiem}
        convertPercentToScore={convertPercentToScore}
      />

      {/* ================= DIALOG KHÓA HỆ THỐNG ================= */}
      <SystemLockedDialog
        open={openSystemLocked}
        onClose={() => setOpenSystemLocked(false)}
      />
    </Box>
  );
}
