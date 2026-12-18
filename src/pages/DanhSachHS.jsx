import React, { useState, useEffect, useContext } from "react";

import {
  Box,
  Typography,
  Paper,
  IconButton,
  Tooltip,
} from "@mui/material";

import { db } from "../firebase";

import { StudentContext } from "../context/StudentContext";
import { ConfigContext } from "../context/ConfigContext";
import { useSelectedClass } from "../context/SelectedClassContext";
import { exportAbsentExcel } from "../utils/exportAbsentExcel";

import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  onSnapshot,
  deleteDoc,
} from "firebase/firestore";

import FileUploadIcon from "@mui/icons-material/FileUpload";
import CloseIcon from "@mui/icons-material/Close";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";

import { useNavigate } from "react-router-dom";
import { LinearProgress } from "@mui/material";
import dayjs from "dayjs";

import { uploadStudents } from "../utils/uploadStudents";
import { createHandleFileChange } from "../utils/handleFileChange";
import { createHandleAddStudent } from "../utils/handleAddStudent";
import { createHandleSaveStudent } from "../utils/handleSaveStudent";
import { createHandleAddClass } from "../utils/handleAddClass";
import { createHandleDeleteStudent } from "../utils/handleDeleteStudent";
import { createHandleDeleteClass } from "../utils/handleDeleteClass";

import StudentAttendanceTable from "../components/StudentAttendanceTable";
import AbsentSummaryTable from "../components/AbsentSummaryTable";
import MonthlyAttendanceCalendar from "../components/MonthlyAttendanceCalendar";
import AttendanceToolbar from "../components/AttendanceToolbar";

import DeleteClassDialog from "../dialog/DeleteClassDialog";
import EditStudentDialog from "../dialog/EditStudentDialog";
import CreateDataConfirmDialog from "../dialog/CreateDataConfirmDialog";

export default function DanhSachHS() {
  const navigate = useNavigate();

  // =========================================================
  // STUDENT CONTEXT
  // =========================================================
  const {
    studentData,
    setStudentData,
  } = useContext(StudentContext);

  // =========================================================
  // CONFIG CONTEXT
  // =========================================================
  const {
    config,
    setConfig,
  } = useContext(ConfigContext);

  const namHocKey = (
    config?.namHoc || "2026-2027"
  ).replace(/-/g, "_");

  // =========================================================
  // SELECTED CLASS CONTEXT
  // =========================================================
  const {
    classes,
    selectedClass,
    setSelectedClass,
    updateClasses,
  } = useSelectedClass();

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [monthlyAttendance, setMonthlyAttendance] = useState({});
  const [showMonth, setShowMonth] = useState(false);
  const [selectedStudentCalendar, setSelectedStudentCalendar] = useState(null);
  // Ngày điểm danh đang chọn: YYYY-MM-DD
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );

  const monthStart = dayjs(attendanceDate).startOf("month");

  const monthDays = Array.from(
    { length: monthStart.daysInMonth() },
    (_, index) =>
      monthStart
        .add(index, "day")
        .format("YYYY-MM-DD")
  );

  const fileInputRef = React.useRef(null);
  const folderInputRef = React.useRef(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [hoveredHS, setHoveredHS] = useState(null);
  const [selectedHS, setSelectedHS] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [newName, setNewName] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [newMaDinhDanh, setNewMaDinhDanh] = useState("");
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [createDataDialogOpen, setCreateDataDialogOpen] = useState(false);
  const [addingClass, setAddingClass] = useState(false);
  const [newClass, setNewClass] = useState("");
  const [newGhiChu, setNewGhiChu] = useState("");
  const [deleteClassDialogOpen, setDeleteClassDialogOpen] = useState(false);

  const [
    selectedClassesToDelete,
    setSelectedClassesToDelete,
  ] = useState([]);

  // =========================================================
  // LẤY CONFIG REALTIME
  // =========================================================
  useEffect(() => {
    const docRef = doc(
      db,
      "CONFIG",
      "config"
    );

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (!docSnap.exists()) return;

        const data = docSnap.data();

        const namHoc =
          data.namHoc || "2026-2027";

        const lop =
          data.lop || "";

        setConfig((prev) => ({
          ...prev,
          namHoc,
          lop,
        }));
      }
    );

    return () => unsubscribe();
  }, [setConfig]);

  // =========================================================
  // CHUẨN HÓA KEY LỚP
  // =========================================================
  const normalizeClassKey = (cls) =>
    String(cls || "").replaceAll(".", "_");

  // =========================================================
  // LẤY DANH SÁCH HỌC SINH
  // =========================================================

  useEffect(() => {
    if (!selectedClass) {
      setStudents([]);
      return;
    }

    const classKey = normalizeClassKey(selectedClass);

    const classRef = collection(
      db,
      `DATA_${namHocKey}`,
      classKey,
      "HOCSINH"
    );

    const compareFullNamesRightToLeft = (a, b) => {
      const partsA = String(a.hoVaTen || "")
        .replace(/\\/g, " ")
        .trim()
        .split(/\s+/);

      const partsB = String(b.hoVaTen || "")
        .replace(/\\/g, " ")
        .trim()
        .split(/\s+/);

      const len = Math.max(partsA.length, partsB.length);

      for (let i = 1; i <= len; i++) {
        const wordA = partsA[partsA.length - i] || "";
        const wordB = partsB[partsB.length - i] || "";

        const cmp = wordA.localeCompare(wordB, "vi", {
          sensitivity: "base",
        });

        if (cmp !== 0) return cmp;
      }

      return 0;
    };

    const unsubscribe = onSnapshot(
      classRef,
      (snapshot) => {
        const studentList = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();

          return {
            ...data,
            maDinhDanh: docSnap.id,
            hoVaTen: data.hoVaTen || "",
            ghiChu: data.ghiChu || "",
            lop: data.lop || selectedClass,
          };
        });

        studentList.sort(compareFullNamesRightToLeft);

        const sortedList = studentList.map((student, index) => ({
          ...student,
          stt: index + 1,
        }));

        setStudents(sortedList);

        // Chỉ cập nhật cache để các component khác có thể sử dụng
        setStudentData((prev) => ({
          ...prev,
          [selectedClass]: sortedList,
        }));
      },
      (err) => {
        console.error("❌ Lỗi realtime danh sách học sinh:", err);
        setStudents([]);
      }
    );

    return () => unsubscribe();
  }, [selectedClass, namHocKey, setStudentData]);


  // =========================================================
  // LẤY TRẠNG THÁI ĐIỂM DANH CỦA NGÀY HIỆN TẠI
  // =========================================================
  useEffect(() => {
    if (!selectedClass || students.length === 0) return;

    const loadAttendance = async () => {
      try {
        const result = {};

        await Promise.all(
          students.map(async (student) => {
            const attendanceRef = doc(
              db,
              `DIEMDANH_${namHocKey}`,
              selectedClass,
              student.maDinhDanh,
              attendanceDate
            );

            const snap = await getDoc(attendanceRef);

            result[student.maDinhDanh] =
              snap.exists() && snap.data()?.vắng === true;
          })
        );

        setAttendance(result);
      } catch (err) {
        console.error("❌ Lỗi lấy dữ liệu điểm danh:", err);
      }
    };

    loadAttendance();
  }, [
    selectedClass,
    namHocKey,
    students,
    attendanceDate,
  ]);

  // =========================================================
  // ĐỔI LỚP
  // =========================================================
  const handleClassChange = (e) => {
    const newClass =
      e.target.value;

    setSelectedClass(newClass);
  };

  const handleAttendanceDateChange = (e) => {
    setAttendanceDate(e.target.value);
  };

  // =========================================================
  // MỞ FILE EXCEL
  // =========================================================
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  // =========================================================
  // IMPORT DANH SÁCH HỌC SINH
  // =========================================================
  
  const handleFileChange = createHandleFileChange({
    selectedClass,
    setUploading,
    setUploadProgress,
    uploadStudents,
    db,
    namHocKey,
    normalizeClassKey,
    setStudents,
    setStudentData,
  });


  // =========================================================
  // SỬA HỌC SINH
  // =========================================================
  const handleEditStudent = (student) => {
    setEditingStudent(student);

    setNewMaDinhDanh(
      student.maDinhDanh || ""
    );

    setNewName(
      student.hoVaTen || ""
    );

    setNewGhiChu(
      student.ghiChu || ""
    );
  };

  // =========================================================
  // MỞ THÊM HỌC SINH
  // =========================================================
  const handleOpenAddStudent = () => {
    setIsAdding(true);

    setEditingStudent(null);
    setNewMaDinhDanh("");
    setNewName("");
    setNewGhiChu("");
  };

  // =========================================================
  // THÊM HỌC SINH
  // =========================================================
  const handleAddStudent = createHandleAddStudent({
    isAdding,
    newMaDinhDanh,
    newName,
    newGhiChu,
    selectedClass,
    db,
    namHocKey,
    students,
    setStudents,
    setStudentData,
    setIsAdding,
    setEditingStudent,
    setNewMaDinhDanh,
    setNewName,
    setNewGhiChu,
  });

  // =========================================================
  // LƯU CHỈNH SỬA HỌC SINH
  // =========================================================
  const handleSaveStudent = createHandleSaveStudent({
    editingStudent,
    newName,
    newMaDinhDanh,
    newGhiChu,
    selectedClass,
    students,
    setStudents,
    setStudentData,
    setIsAdding,
    setEditingStudent,
    db,
    namHocKey,
  });

  // =========================================================
  // XÓA HỌC SINH
  // =========================================================
  const handleDeleteStudent = createHandleDeleteStudent({
    selectedClass,
    setIsAdding,
    setEditingStudent,
    students,
    setStudents,
    setStudentData,
    db,
    namHocKey,
    setHoveredHS,
  });

  // =========================================================
  // THÊM LỚP
  // =========================================================
  const handleAddClass = createHandleAddClass({
    newClass,
    classes,
    updateClasses,
    setSelectedClass,
    setAddingClass,
    setNewClass,
  });

  // =========================================================
  // MỞ GIAO DIỆN CHỌN LỚP ĐỂ XÓA
  // =========================================================
  const handleOpenDeleteClassDialog =
    () => {
      setSelectedClassesToDelete(
        []
      );

      setDeleteClassDialogOpen(
        true
      );
    };

  // =========================================================
  // CHỌN / BỎ CHỌN MỘT LỚP
  // =========================================================
  const handleToggleDeleteClass = (
    className
  ) => {
    setSelectedClassesToDelete(
      (prev) =>
        prev.includes(className)
          ? prev.filter(
              (cls) =>
                cls !== className
            )
          : [
              ...prev,
              className,
            ]
    );
  };

  // =========================================================
  // CHỌN / BỎ CHỌN TẤT CẢ
  // =========================================================
  const handleToggleAllDeleteClasses =
    () => {
      if (
        selectedClassesToDelete.length ===
        classes.length
      ) {
        setSelectedClassesToDelete(
          []
        );
      } else {
        setSelectedClassesToDelete(
          [...classes]
        );
      }
    };

  // =========================================================
  // XÓA CÁC LỚP ĐÃ CHỌN
  // =========================================================
  const handleDeleteClass = createHandleDeleteClass({
    selectedClassesToDelete,
    classes,
    selectedClass,
    updateClasses,
    setSelectedClass,
    setSelectedClassesToDelete,
    setDeleteClassDialogOpen,
  });

  // =========================================================
  // CHECK / UNCHECK ĐIỂM DANH
  // =========================================================
  const handleAttendanceChange = async (
    maDinhDanh,
    checked
  ) => {
    const attendanceRef = doc(
      db,
      `DIEMDANH_${namHocKey}`,
      selectedClass,
      maDinhDanh,
      attendanceDate
    );

    // =======================================================
    // LƯU TRẠNG THÁI CŨ ĐỂ ROLLBACK NẾU FIRESTORE LỖI
    // =======================================================
    const oldValue =
      !!attendance[maDinhDanh];

    // =======================================================
    // 1. CẬP NHẬT UI NGAY LẬP TỨC
    // =======================================================
    setAttendance((prev) => {
      const next = { ...prev };

      if (checked) {
        next[maDinhDanh] = true;
      } else {
        delete next[maDinhDanh];
      }

      return next;
    });

    // =======================================================
    // 2. LƯU FIRESTORE
    // =======================================================
    try {
      if (checked) {
        // VẮNG → TẠO DOCUMENT
        await setDoc(
          attendanceRef,
          {
            vắng: true,
          },
          {
            merge: true,
          }
        );
      } else {
        // CÓ MẶT → XÓA DOCUMENT
        await deleteDoc(attendanceRef);
      }
    } catch (err) {
      console.error(
        "❌ Lỗi lưu điểm danh:",
        err
      );

      // =====================================================
      // 3. FIRESTORE LỖI → KHÔI PHỤC TRẠNG THÁI CŨ
      // =====================================================
      setAttendance((prev) => {
        const next = { ...prev };

        if (oldValue) {
          next[maDinhDanh] = true;
        } else {
          delete next[maDinhDanh];
        }

        return next;
      });
    }
  };

  // =========================================================
  // LẤY ĐIỂM DANH CẢ THÁNG
  // =========================================================
  useEffect(() => {
    if (
      !showMonth ||
      !selectedClass ||
      students.length === 0
    ) {
      return;
    }

    const loadMonthlyAttendance = async () => {
      try {
        const result = {};

        await Promise.all(
          students.map(async (student) => {
            const studentRef = collection(
              db,
              `DIEMDANH_${namHocKey}`,
              selectedClass,
              student.maDinhDanh
            );

            const snapshot = await getDocs(studentRef);

            const studentAttendance = {};

            snapshot.forEach((docSnap) => {
              const date = docSnap.id;

              if (
                monthDays.includes(date) &&
                docSnap.data()?.vắng === true
              ) {
                studentAttendance[date] = true;
              }
            });

            result[student.maDinhDanh] =
              studentAttendance;
          })
        );

        setMonthlyAttendance(result);
      } catch (err) {
        console.error(
          "❌ Lỗi lấy điểm danh tháng:",
          err
        );
      }
    };

    loadMonthlyAttendance();
  }, [
    showMonth,
    selectedClass,
    namHocKey,
    students,
    attendanceDate,
  ]);

  // =========================================================
  // CHỌN NGÀY TỪ LỊCH THÁNG
  // Lịch tháng chỉ xem.
  // Bấm ngày -> quay về điểm danh ngày đó.
  // =========================================================
  const handleSelectMonthDate = (date) => {
    setAttendanceDate(date);
    setShowMonth(false);
  };

  // =========================================================
  // MỞ LỊCH ĐIỂM DANH CÁ NHÂN
  // =========================================================
  const handleOpenStudentCalendar = (student) => {
    setSelectedStudentCalendar(student);
  };

  // =========================================================
  // THỐNG KÊ ĐIỂM DANH NGÀY
  // =========================================================
  const totalStudents = students.length;

  const absentCount = students.filter(
    (student) =>
      !!attendance[student.maDinhDanh]
  ).length;

  const presentCount =
    Math.max(
      0,
      totalStudents - absentCount
    );

  // =========================================================
  // THỐNG KÊ ĐIỂM DANH THÁNG THEO NGÀY
  // =========================================================
  const monthlyDaySummary = monthDays.reduce(
    (result, date) => {
      const absentStudents = students.filter(
        (student) =>
          !!monthlyAttendance[
            student.maDinhDanh
          ]?.[date]
      );

      result[date] = {
        absentCount:
          absentStudents.length,

        students:
          absentStudents,
      };

      return result;
    },
    {}
  );

  // =========================================================
  // SỐ NGÀY VẮNG CỦA TỪNG HỌC SINH
  // =========================================================
  const getStudentAbsentDates = (student) => {
    return monthDays.filter(
      (date) =>
        !!monthlyAttendance[
          student.maDinhDanh
        ]?.[date]
    );
  };

  const handleExportAbsentExcel = async () => {
    await exportAbsentExcel({
      selectedClass,
      students,
      monthDays,
      monthlyAttendance,
      attendanceDate,
    });
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background:
          "linear-gradient(to bottom, #e3f2fd, #bbdefb)",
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
        //maxWidth: showMonth ? "70%" : 750,
        maxWidth: 800,
        bgcolor: "white",
        position: "relative",
        transition: "max-width 0.2s ease",
      }}
    >
        {/* =================================================
            NÚT ĐÓNG
        ================================================= */}

        <IconButton
          onClick={() => window.close()}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: "#64748b",
            backgroundColor:
              "#f1f5f9",

            "&:hover": {
              backgroundColor:
                "#e2e8f0",
              color: "#ef4444",
            },

            boxShadow:
              "0 4px 12px rgba(0,0,0,0.08)",
          }}
        >
          <CloseIcon />
        </IconButton>

        {/* =================================================
            ICON CÔNG CỤ
        ================================================= */}

        <Box
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            display: "flex",
            gap: 1,
            zIndex: 1000,
          }}
        >
          {/* IMPORT EXCEL */}

          <Tooltip
            title="Tải danh sách học sinh từ Excel"
          >
            <IconButton
              onClick={
                handleUploadClick
              }
              sx={{
                color: "#1976d2",
                bgcolor:
                  "rgba(25,118,210,0.1)",

                "&:hover": {
                  bgcolor:
                    "rgba(25,118,210,0.2)",
                },
              }}
            >
              <FileUploadIcon />
            </IconButton>
          </Tooltip>

          {/* IMPORT THƯ MỤC */}

          <Tooltip
            title="Tải thư mục danh sách học sinh từ C1"
          >
            <IconButton
              onClick={() =>
                folderInputRef.current?.click()
              }
              sx={{
                color: "#2e7d32",
                bgcolor:
                  "rgba(46,125,50,0.1)",

                "&:hover": {
                  bgcolor:
                    "rgba(46,125,50,0.2)",
                },
              }}
            >
              <FolderOpenIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {/* =================================================
            TIÊU ĐỀ
        ================================================= */}

        <Box
          sx={{
            textAlign: "center",
            mt: {
              xs: 4,
              sm: 0,
            },
            mb: 3,
          }}
        >
          <Typography
            variant="h5"
            fontWeight="bold"
            sx={{
              color: "#1976d2",
            }}
          >
            DANH SÁCH HỌC SINH
          </Typography>
        </Box>

        {/* =================================================
            CHỌN LỚP
        ================================================= */}

        <AttendanceToolbar
          selectedClass={selectedClass}
          handleClassChange={handleClassChange}
          classes={classes}
          attendanceDate={attendanceDate}
          setAttendanceDate={setAttendanceDate}
          showMonth={showMonth}
          setShowMonth={setShowMonth}
          setAddingClass={setAddingClass}
          handleOpenDeleteClassDialog={handleOpenDeleteClassDialog}
          handleExportAbsentExcel={handleExportAbsentExcel}
          students={students}
          addingClass={addingClass}
          newClass={newClass}
          setNewClass={setNewClass}
          handleAddClass={handleAddClass}
        />

        {/* =================================================
            TIẾN TRÌNH UPLOAD
        ================================================= */}

        {uploading && (
          <Box
            sx={{
              mt: 3,
              mb: 2,
              display: "flex",
              justifyContent:
                "center",
            }}
          >
            <Box
              sx={{
                width: "25%",
                minWidth: 220,
              }}
            >
              <LinearProgress
                variant="determinate"
                value={
                  uploadProgress
                }
                sx={{
                  height: 3,
                  borderRadius: 5,
                  bgcolor:
                    "rgba(25,118,210,0.15)",

                  "& .MuiLinearProgress-bar":
                    {
                      borderRadius: 5,
                    },

                  mb: 1,
                }}
              />

              <Typography
                fontSize={14}
                mb={0.5}
                textAlign="center"
              >
                Đang tải dữ liệu:{" "}
                {
                  uploadProgress
                }
                %
              </Typography>
            </Box>
          </Box>
        )}

        {/* =================================================
          DANH SÁCH HỌC SINH
        ================================================= */}
        {!showMonth ? (
          <>
            {/* =================================================
                THỐNG KÊ NGÀY
            ================================================= */}
            <Box
              sx={{
                mb: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: {
                  xs: 1,
                  sm: 2,
                },
                flexWrap: "wrap",
              }}
            >
              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 0.8,
                  borderRadius: 2,
                  border: "1px solid #e2e8f0",
                  bgcolor: "#f8fafc",
                }}
              >
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#475569",
                  }}
                >
                  👥 SS: {totalStudents}
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 0.8,
                  borderRadius: 2,
                  border: "1px solid #bbf7d0",
                  bgcolor: "#f0fdf4",
                }}
              >
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#15803d",
                  }}
                >
                  ✓ HD: {presentCount}
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 0.8,
                  border: "1px solid #fecaca",
                  borderRadius: 2,
                  bgcolor: "#fef2f2",
                }}
              >
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#dc2626",
                  }}
                >
                  ✕ V: {absentCount}
                </Typography>
              </Paper>
            </Box>

            {/* =================================================
                CẢNH BÁO CHƯA ĐIỂM DANH ĐỦ
            ================================================= */}
            {totalStudents > 0 &&
              absentCount === 0 && (
                <Typography
                  sx={{
                    textAlign: "center",
                    mb: 1.5,
                    fontSize: 13,
                    color: "#64748b",
                  }}
                >
                  {/*✓ Tất cả học sinh đang được ghi nhận có mặt*/}
                </Typography>
              )}

            {/* =================================================
                BẢNG ĐIỂM DANH NGÀY
            ================================================= */}
            <StudentAttendanceTable
              students={students}
              attendance={attendance}
              setHoveredHS={setHoveredHS}
              setSelectedHS={setSelectedHS}
              handleAttendanceChange={handleAttendanceChange}
              selectedHS={selectedHS}
              hoveredHS={hoveredHS}
              setIsAdding={setIsAdding}
              setEditingStudent={setEditingStudent}
              setNewName={setNewName}
              setNewMaDinhDanh={setNewMaDinhDanh}
              setNewGhiChu={setNewGhiChu}
              handleEditStudent={handleEditStudent}
              setStudentToDelete={setStudentToDelete}
              setDeleteDialogOpen={setDeleteDialogOpen}
            />;
          </>
        ) : (
          /* =================================================
              LỊCH THÁNG - CHỈ XEM
          ================================================= */
          <Box>
            {/* HEADER LỊCH */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mb: 2,
                gap: 1,
                flexWrap: "wrap",
              }}
            >
              <Typography
                sx={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#1976d2",
                }}
              >
                THÁNG {dayjs(attendanceDate).format("MM/YYYY")}
              </Typography>
            </Box>

            {/* =================================================
                LỊCH
            ================================================= */}
            <MonthlyAttendanceCalendar
              monthStart={monthStart}
              monthDays={monthDays}
              monthlyDaySummary={monthlyDaySummary}
              attendanceDate={attendanceDate}
              handleSelectMonthDate={handleSelectMonthDate}
            />

            {/* =================================================
                CHÚ THÍCH
            ================================================= */}
            <Box
              sx={{
                mt: 1.5,
                display: "flex",
                justifyContent: "center",
                gap: 3,
                flexWrap: "wrap",
              }}
            >
              <Typography
                sx={{
                  fontSize: 13,
                  color: "#64748b",
                }}
              >
                ✕ Có học sinh vắng
              </Typography>

              <Typography
                sx={{
                  fontSize: 13,
                  color: "#64748b",
                }}
              >
                Bấm ngày để điểm danh
              </Typography>
            </Box>

            {/* =================================================
            DANH SÁCH HỌC SINH VẮNG TRONG THÁNG
            ================================================= */}
            <Box sx={{ mt: 3 }}>
            <Typography
              sx={{
                fontWeight: 700,
                color: "#1976d2",
                mb: 2,
              }}
            >
              TỔNG HỢP ĐIỂM DANH
            </Typography>

            <AbsentSummaryTable
              students={students}
              getStudentAbsentDates={getStudentAbsentDates}
            />
          </Box>
        </Box>
      )}

      </Paper>

      {/* ===================================================
          FILE EXCEL
      =================================================== */}

      <input
        ref={fileInputRef}
        type="file"
        hidden
        accept=".xlsx"
        multiple
        onChange={
          handleFileChange
        }
      />

      {/* ===================================================
          THƯ MỤC HỌC SINH
      =================================================== */}

      <input
        ref={folderInputRef}
        type="file"
        hidden
        multiple
        webkitdirectory=""
        onChange={
          handleFileChange
        }
      />

      {/* ===================================================
          DIALOG THÊM / SỬA / XÓA
      =================================================== */}

      <EditStudentDialog
        open={
          isAdding ||
          !!editingStudent ||
          deleteDialogOpen
        }
        onClose={() => {
          setIsAdding(false);
          setEditingStudent(null);
          setDeleteDialogOpen(false);
          setStudentToDelete(null);
        }}
        student={
          editingStudent ||
          studentToDelete
        }
        newName={newName}
        setNewName={setNewName}
        newMaDinhDanh={
          newMaDinhDanh
        }
        setNewMaDinhDanh={
          setNewMaDinhDanh
        }
        newGhiChu={newGhiChu}
        setNewGhiChu={setNewGhiChu}
        isAdding={isAdding}
        onSave={
          isAdding
            ? handleAddStudent
            : handleSaveStudent
        }
        isConfirm={
          deleteDialogOpen
        }
        onConfirm={async () => {
          if (
            studentToDelete
          ) {
            await handleDeleteStudent(
              studentToDelete
            );

            setDeleteDialogOpen(
              false
            );

            setStudentToDelete(
              null
            );
          }
        }}
      />

      {/* ===================================================
          DIALOG KHỞI TẠO DATA
      =================================================== */}

      <CreateDataConfirmDialog
        open={
          createDataDialogOpen
        }
        onClose={() =>
          setCreateDataDialogOpen(
            false
          )
        }
        configData={config}
      />

      {/* ===================================================
      DIALOG CHỌN LỚP ĐỂ XÓA
      =================================================== */}
      <DeleteClassDialog
        deleteClassDialogOpen={deleteClassDialogOpen}
        setDeleteClassDialogOpen={setDeleteClassDialogOpen}
        setSelectedClassesToDelete={setSelectedClassesToDelete}
        classes={classes}
        selectedClassesToDelete={selectedClassesToDelete}
        handleToggleAllDeleteClasses={handleToggleAllDeleteClasses}
        handleToggleDeleteClass={handleToggleDeleteClass}
        handleDeleteClass={handleDeleteClass}
      />
    </Box>
  );
}
