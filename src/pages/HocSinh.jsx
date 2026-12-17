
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
} from "firebase/firestore";

import { StudentContext } from "../context/StudentContext";
import { ConfigContext } from "../context/ConfigContext";
import { useSelectedClass } from "../context/SelectedClassContext";

import { useNavigate } from "react-router-dom";

import Draggable from "react-draggable";

import CloseIcon from "@mui/icons-material/Close";
import GroupIcon from "@mui/icons-material/Group";
import HistoryIcon from "@mui/icons-material/History";
import GroupsIcon from "@mui/icons-material/Groups";

import DoneDialog from "../dialog/StatusResultDialogHS";
import StudentStatusDialog from "../dialog/StudentStatusDialog";
import SystemLockedDialog from "../dialog/SystemLockedDialog";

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
  const {
    classes,
    selectedClass,
    setSelectedClass,
  } = useSelectedClass();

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

  // ================= MỞ TRANG TRẮC NGHIỆM GAME =================
  // Chuyển sang trang TracNghiem_Game và truyền thông tin học sinh.
  // ================= MỞ TRANG TRẮC NGHIỆM GAME =================
const openExamGame = (student) => {
  const examType = String(config?.examType || "")
    .trim()
    .toLowerCase();

  if (
    examType !== "treasure-map" &&
    examType !== "knowledge-arena"
  ) {
    return false;
  }

  saveRecentStudent(student);

  // Phân luồng theo examType
  const targetPath =
    examType === "knowledge-arena"
      ? "/tracnghiem-dau-truong"
      : "/tracnghiem-game";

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
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, "CONFIG", "config");
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) return;

        const data = docSnap.data();

        const tuan = data.tuan || 1;
        const lopFromFirestore =
          typeof data.lop === "string" ? data.lop.trim() : "";

        if (!selectedClass && lopFromFirestore) {
          setSelectedClass(lopFromFirestore);
        }

        setSelectedWeek(tuan);
      } catch (err) {
        console.error("❌ Lỗi khi lấy CONFIG/config:", err);
      }
    };

    fetchConfig();
  }, [selectedClass, setSelectedClass]);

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
    if (config?.kiemTraDinhKi) return "ktdk";
    if (config?.baiTapTuan) return "btt";
    if (config?.danhGiaTuan) return "dgt";
    if (config?.phieuHocTap) return "pht";
    if (config?.kiemTraBaiCu) return "ktbc";
    if (config?.onTap) return "ontap";

    return "normal";
  };

  // ================= TIÊU ĐỀ TRANG =================
  const getPageTitle = () => {
    const cfg = config || {};
    const mode = String(getMode(cfg) || cfg.examType || "")
      .trim()
      .toLowerCase();

    if (mode === "ditimkhobau" || cfg.diTimKhoBau) {
      return cfg.tuan ? `ĐI TÌM KHO BÁU - TUẦN ${cfg.tuan}` : "ĐI TÌM KHO BÁU";
    }

    if (mode === "dautruongtrithuc" || cfg.dauTruongTriThuc) {
      return cfg.tuan
        ? `ĐẤU TRƯỜNG KIẾN THỨC - TUẦN ${cfg.tuan}`
        : "ĐẤU TRƯỜNG KIẾN THỨC";
    }

    switch (mode) {
      case "btt":
        return `BÀI TẬP - TUẦN ${cfg.tuan || ""}`;

      case "dgt":
        return `TỰ ĐÁNH GIÁ - TUẦN ${cfg.tuan || ""}`;

      case "pht":
        return `PHIẾU HỌC TẬP - TUẦN ${cfg.tuan || ""}`;

      case "ktbc":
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
  const handleRecentStudentClick = async (student) => {
    if (config?.khoaHeThong) {
      setOpenSystemLocked(true);
      return;
    }

    if (!selectedClass || !student.maDinhDanh) return;

    // Ưu tiên chuyển sang trang TracNghiem_Game.
    if (openExamGame(student)) return;

    const subjectKey =
      config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

    const classKey = selectedClass.replace(/\./g, "_");

    try {
      const hsRef = doc(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH",
        student.maDinhDanh
      );

      const hsSnap = await getDoc(hsRef);

      const data = hsSnap.exists() ? hsSnap.data() : {};

      const dgtxData = data?.[subjectKey]?.dgtx || {};
      const ktdkData = data?.[subjectKey]?.ktdk || {};

      const mode = getMode(config || {});

      // ================= BÀI TẬP TUẦN =================
      if (mode === "btt") {
        if (!selectedWeek) {
          setDoneMessage("⚠️ Chưa chọn tuần.");
          setOpenDoneDialog(true);
          return;
        }

        const currentWeekData =
          dgtxData[`tuan_${selectedWeek}`] || {};

        if (currentWeekData.TN_diem != null) {
          setDoneStudent({
            hoVaTen: student.hoVaTen,
            diemTN: currentWeekData.TN_diem,
            status: currentWeekData.status || "",
          });

          setOpenDoneDialog(true);
          return;
        }

        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
          },
        });

        return;
      }

      // ================= KIỂM TRA ĐỊNH KỲ =================
      if (mode === "ktdk") {
        const hocKyMap = {
          "Giữa kỳ I": "GKI",
          "Cuối kỳ I": "CKI",
          "Giữa kỳ II": "GKII",
          "Cuối năm": "CN",
        };

        const hocKyCode = hocKyMap[config?.hocKy];

        if (!hocKyCode) {
          setDoneMessage("⚠️ Cấu hình học kỳ không hợp lệ.");
          setOpenDoneDialog(true);
          return;
        }

        const hocKyData = ktdkData?.[hocKyCode] || {};
        const lyThuyet = hocKyData?.lyThuyet ?? null;

        if (lyThuyet != null) {
          setDoneStudent({
            hoVaTen: hocKyData?.hoVaTen ?? student.hoVaTen,
            diemTN: lyThuyet,
            nhanXet: hocKyData?.nhanXet || "",
          });

          setOpenDoneDialog(true);
          return;
        }

        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
          },
        });

        return;
      }

      // ================= ÔN TẬP =================
      // ================= ÔN TẬP =================
      if (mode === "ontap") {
        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
            hocKy: config?.hocKy,
            namHoc: config?.namHoc,
            autoStart: true,
          },
        });

        return;
      }

      // ================= ĐÁNH GIÁ TUẦN =================
      if (mode === "dgt") {
        const currentWeekData =
          dgtxData[`tuan_${selectedWeek}`] || {};

        setExpandedStudent({
          ...student,
          status: currentWeekData.status || "",
        });

        return;
      }

      // ================= FALLBACK =================
      navigate("/tracnghiem", {
        state: {
          studentId: student.maDinhDanh,
          fullname: student.hoVaTen,
          lop: selectedClass,
          selectedWeek,
          mon: config?.mon || "Tin học",
        },
      });
    } catch (err) {
      console.error("❌ Lỗi khi click học sinh:", err);

      setDoneMessage("⚠️ Có lỗi khi kiểm tra trạng thái bài.");
      setOpenDoneDialog(true);
    }

    saveRecentStudent(student);
  };

  // ================= CLICK HỌC SINH TOÀN LỚP =================
  const handleClassStudentClick = async (student) => {
    if (config?.khoaHeThong) {
      setOpenSystemLocked(true);
      return;
    }

    if (!selectedClass || !student.maDinhDanh) return;

    // Ưu tiên chuyển sang trang TracNghiem_Game.
    if (openExamGame(student)) return;

    try {
      const mode = getMode(config || {});

      const classKey = selectedClass.replace(/\./g, "_");

      const subjectKey =
        config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

      // ================= BÀI TẬP TUẦN =================
      if (mode === "btt") {
        if (!selectedWeek) {
          setDoneMessage("⚠️ Chưa chọn tuần.");
          setOpenDoneDialog(true);
          return;
        }

        const hsRef = doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          student.maDinhDanh
        );

        const hsSnap = await getDoc(hsRef);
        const data = hsSnap.exists() ? hsSnap.data() : {};

        const dgtxData = data?.[subjectKey]?.dgtx || {};
        const weekInfo = dgtxData[`tuan_${selectedWeek}`] || {};

        const daLamBai =
          weekInfo?.TN_diem !== undefined &&
          weekInfo?.TN_diem !== null;

        if (daLamBai) {
          setDoneStudent({
            hoVaTen: student.hoVaTen,
            diemTN: weekInfo?.TN_diem ?? weekInfo?.TN_status,
          });

          setOpenDoneDialog(true);
        } else {
          navigate("/tracnghiem", {
            state: {
              studentId: student.maDinhDanh,
              fullname: student.hoVaTen,
              lop: selectedClass,
              selectedWeek,
              mon: config?.mon || "Tin học",
            },
          });
        }

        saveRecentStudent(student);
        return;
      }

      // ================= KIỂM TRA ĐỊNH KỲ =================
      if (mode === "ktdk") {
        const hocKyMap = {
          "Giữa kỳ I": "GKI",
          "Cuối kỳ I": "CKI",
          "Giữa kỳ II": "GKII",
          "Cuối năm": "CN",
        };

        const hocKyCode = hocKyMap[config?.hocKy];

        if (!hocKyCode) {
          setDoneMessage("⚠️ Cấu hình học kỳ không hợp lệ.");
          setOpenDoneDialog(true);
          return;
        }

        const hsRef = doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          student.maDinhDanh
        );

        const hsSnap = await getDoc(hsRef);
        const data = hsSnap.exists() ? hsSnap.data() : {};

        const ktdkData =
          data?.[subjectKey]?.ktdk?.[hocKyCode] || {};

        const lyThuyet =
          ktdkData?.lyThuyet ?? ktdkData?.LyThuyet ?? null;

        if (lyThuyet != null) {
          setDoneStudent({
            hoVaTen: ktdkData?.hoVaTen ?? student.hoVaTen,
            diemTN: lyThuyet,
            nhanXet: ktdkData?.nhanXet || "",
          });

          setOpenDoneDialog(true);
        } else {
          navigate("/tracnghiem", {
            state: {
              studentId: student.maDinhDanh,
              fullname: student.hoVaTen,
              lop: selectedClass,
              selectedWeek,
              mon: config?.mon || "Tin học",
            },
          });
        }

        saveRecentStudent(student);
        return;
      }

      // ================= ÔN TẬP =================
      if (mode === "ontap") {
        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
            hocKy: config?.hocKy,
            namHoc: config?.namHoc,
            autoStart: true,
          },
        });

        saveRecentStudent(student);
        return;
      }

      // ================= ĐÁNH GIÁ TUẦN =================
      if (mode === "dgt") {
        if (!selectedWeek) {
          setDoneMessage("⚠️ Chưa chọn tuần.");
          setOpenDoneDialog(true);
          return;
        }

        const hsRef = doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          student.maDinhDanh
        );

        const hsSnap = await getDoc(hsRef);
        const data = hsSnap.exists() ? hsSnap.data() : {};

        const dgtxData = data?.[subjectKey]?.dgtx || {};
        const weekInfo = dgtxData[`tuan_${selectedWeek}`] || {};

        const currentStatus =
          weekInfo?.status ?? weekInfo?.TN_status ?? "";

        setExpandedStudent({
          ...student,
          status: currentStatus,
        });

        setStudentStatus((prev) => ({
          ...prev,
          [student.maDinhDanh]: currentStatus,
        }));

        saveRecentStudent(student);
        return;
      }

      // ================= FALLBACK =================
      navigate("/tracnghiem", {
        state: {
          studentId: student.maDinhDanh,
          fullname: student.hoVaTen,
          lop: selectedClass,
          selectedWeek,
          mon: config?.mon || "Tin học",
        },
      });

      saveRecentStudent(student);
    } catch (err) {
      console.error("❌ Lỗi khi click học sinh:", err);

      setDoneMessage("⚠️ Có lỗi khi kiểm tra trạng thái bài.");
      setOpenDoneDialog(true);
    }
  };

  // ================= GIAO DIỆN =================
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: "linear-gradient(to bottom, #e3f2fd, #bbdefb)",
        pt: 3,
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
        <IconButton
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
        </IconButton>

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
        {config?.hienThiTenGanDay &&
          recentStudents.length > 0 &&
          !showAll && (
            <Box
              sx={{
                width: "100%",
                maxWidth: 1200,
                mx: "auto",
                mb: 4,
              }}
            >
              <Typography
                sx={{
                  fontSize: 24,
                  fontWeight: 600,
                  color: "#0f172a",
                }}
              >
                Học sinh gần đây
              </Typography>

              <Typography
                sx={{
                  fontSize: 14,
                  color: "#64748b",
                  mt: 0.5,
                  mb: 3,
                }}
              >
                Truy cập nhanh học sinh vừa thao tác
              </Typography>

              <Box
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  gap: 2.5,
                  overflowX: { xs: "visible", sm: "auto" },
                  overflowY: "visible",
                  pb: 1,
                  scrollSnapType: { xs: "none", sm: "x mandatory" },

                  "&::-webkit-scrollbar": {
                    height: 8,
                  },

                  "&::-webkit-scrollbar-thumb": {
                    background: "#cbd5e1",
                    borderRadius: 999,
                  },
                }}
              >
                {recentStudents.slice(0, 4).map((student, index) => (
                  <Paper
                    key={student.maDinhDanh}
                    onClick={() => handleRecentStudentClick(student)}
                    elevation={0}
                    sx={{
                      flexShrink: 0,
                      width: { xs: "100%", sm: 260 },
                      minWidth: { xs: "100%", sm: 260 },
                      borderRadius: "30px",
                      cursor: "pointer",
                      overflow: "hidden",
                      position: "relative",
                      border: "1px solid rgba(226,232,240,.9)",
                      background: "linear-gradient(180deg,#ffffff,#f8fbff)",
                      boxShadow: "0 8px 28px rgba(15,23,42,.06)",
                      transition: ".25s ease",

                      "&:hover": {
                        boxShadow: "0 18px 40px rgba(37,99,235,.16)",
                        borderColor: "#93c5fd",
                      },

                      "&::before": {
                        content: '""',
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        height: 6,
                        background:
                          index % 2 === 0
                            ? "linear-gradient(90deg,#2563eb,#60a5fa)"
                            : "linear-gradient(90deg,#7c3aed,#a78bfa)",
                      },
                    }}
                  >
                    <Box sx={{ p: 2.5, textAlign: "center" }}>
                      <Box
                        sx={{
                          width: 72,
                          height: 72,
                          borderRadius: "24px",
                          mx: "auto",
                          mb: 2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background:
                            index % 2 === 0
                              ? "linear-gradient(135deg,#2563eb,#60a5fa)"
                              : "linear-gradient(135deg,#7c3aed,#a78bfa)",
                          boxShadow: "0 14px 30px rgba(37,99,235,.22)",
                        }}
                      >
                        <GroupIcon sx={{ color: "#fff", fontSize: 34 }} />
                      </Box>

                      <Typography
                        sx={{
                          fontSize: 18,
                          fontWeight: 700,
                          color: "#0f172a",
                          textTransform: "uppercase",
                          minHeight: 48,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {student.hoVaTen}
                      </Typography>

                      <Typography
                        sx={{
                          mt: 1,
                          fontSize: 13,
                          color: "#64748b",
                          fontWeight: 600,
                        }}
                      >
                        Học sinh lớp {selectedClass}
                      </Typography>

                      <Box sx={{ mt: 1.5, textAlign: "center" }}>
                        <Box
                          sx={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            px: 1.2,
                            py: 0.35,
                            borderRadius: "14px",
                            background: "#eff6ff",
                            color: "#2563eb",
                            fontWeight: 700,
                            fontSize: 14,
                            border: "1px solid #dbeafe",
                          }}
                        >
                          STT: {student.stt}
                        </Box>
                      </Box>

                      <Box
                        sx={{
                          mt: 2.5,
                          py: 1.2,
                          borderRadius: "16px",
                          fontWeight: 700,
                          fontSize: 14,
                          color: "#2563eb",
                          background: "#eff6ff",
                          transition: ".2s",
                        }}
                      >
                        Bắt đầu làm bài
                      </Box>
                    </Box>
                  </Paper>
                ))}
              </Box>

              {/* XEM TOÀN BỘ LỚP */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "flex-start",
                  mt: 3,
                }}
              >
                <Box
                  onClick={() => {
                    if (!selectedClass) return;
                    setShowAll(true);
                  }}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 3,
                    py: 1.6,
                    borderRadius: "18px",
                    cursor: "pointer",
                    background: selectedClass
                      ? "linear-gradient(135deg,#eff6ff,#f8fbff)"
                      : "#e5e7eb",
                    border: "1px solid #dbeafe",
                    boxShadow: "0 8px 22px rgba(37,99,235,.12)",
                    opacity: selectedClass ? 1 : 0.5,
                    pointerEvents: selectedClass ? "auto" : "none",
                  }}
                >
                  <GroupsIcon sx={{ color: "#2563eb", fontSize: 28 }} />

                  <Typography
                    sx={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#2563eb",
                    }}
                  >
                    Xem toàn bộ lớp
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}

        {/* ================= DANH SÁCH TOÀN LỚP ================= */}
        {(!config?.hienThiTenGanDay ||
          recentStudents.length === 0 ||
          showAll) && (
          <Box
            sx={{
              width: "100%",
              maxWidth: 1300,
              mx: "auto",
              mb: 4,
            }}
          >
            <Grid container spacing={2} justifyContent="center">
              {columns.map((col, colIdx) => (
                <Grid item key={colIdx}>
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                    }}
                  >
                    {col.map((student) => (
                      <Paper
                        key={student.maDinhDanh}
                        elevation={3}
                        sx={{
                          minWidth: 120,
                          width: { xs: "75vw", sm: "auto" },
                          p: 2,
                          borderRadius: 2,
                          cursor: "pointer",
                          textAlign: "left",
                          bgcolor: "#ffffff",
                          transition: "0.2s",

                          "&:hover": {
                            transform: "scale(1.03)",
                            boxShadow: 4,
                            bgcolor: "#f5f5f5",
                          },
                        }}
                        onClick={() => handleClassStudentClick(student)}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <Typography
                            variant="subtitle2"
                            fontWeight="medium"
                          >
                            {student.stt}. {student.hoVaTen}
                          </Typography>
                        </Box>
                      </Paper>
                    ))}
                  </Box>
                </Grid>
              ))}
            </Grid>

            {/* CHUYỂN VỀ GẦN ĐÂY */}
            {config?.hienThiTenGanDay &&
              recentStudents.length > 0 && (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "flex-start",
                    mt: 3,
                  }}
                >
                  <Box
                    onClick={() => setShowAll(false)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      px: 3,
                      py: 1.6,
                      borderRadius: "18px",
                      cursor: "pointer",
                      background: "linear-gradient(135deg,#eff6ff,#f8fbff)",
                      border: "1px solid #dbeafe",
                      boxShadow: "0 8px 22px rgba(37,99,235,.12)",
                      transition: ".2s",

                      "&:hover": {
                        boxShadow: "0 12px 30px rgba(37,99,235,.18)",
                      },
                    }}
                  >
                    <HistoryIcon
                      sx={{
                        color: "#2563eb",
                        fontSize: 28,
                      }}
                    />

                    <Typography
                      sx={{
                        fontSize: 16,
                        fontWeight: 700,
                        color: "#2563eb",
                      }}
                    >
                      Chế độ xem: Gần đây
                    </Typography>
                  </Box>
                </Box>
              )}
          </Box>
        )}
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
