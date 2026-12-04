// ================= REACT =================
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

// ================= MATERIAL UI =================
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
} from "@mui/material";

// ================= MATERIAL UI ICONS =================
import SendIcon from "@mui/icons-material/Send";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import SettingsIcon from "@mui/icons-material/Settings";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";

import {
  doc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
} from "firebase/firestore";

import { db } from "../firebase";

import { useLocation } from "react-router-dom";

import confetti from "canvas-confetti";

import QuizLoading from "../components/quiz/QuizLoading";
import QuizQuestion from "../Types/questions/options/QuizQuestion";
import ImageZoomDialog from "../dialog/ImageZoomDialog";
import TimeLimitDialog from "../dialog_Tools/TimeLimitDialog";

import { processQuestions } from "../utils/processQuestions";
import { buildRuntimeQuestions } from "../utils/buildRuntimeQuestions";
import { handleSubmitQuizPHT } from "../utils/submitQuizPHT";
import { exportPhieuHocTapPDF } from "../utils/exportPhieuHocTapPDF";

export default function PhieuHocTap() {

const DEFAULT_HEADER_BACKGROUND = "";

const [headerBackground, setHeaderBackground] = useState(
  DEFAULT_HEADER_BACKGROUND
);

const location = useLocation();
const locationState = location.state || {};

const [questions, setQuestions] = useState([]);
const [answers, setAnswers] = useState({});
const [submitted, setSubmitted] = useState(false);
const [score, setScore] = useState(0);
const [started, setStarted] = useState(false);

const [startTime, setStartTime] = useState(null);
const [timeLeft, setTimeLeft] = useState(0);
const [unansweredQuestions, setUnansweredQuestions] = useState([]);

const [configData, setConfigData] = useState(null);
const [selectedWeek, setSelectedWeek] = useState(1);
const [subject, setSubject] = useState("Tin học");

const [choXemDiem, setChoXemDiem] = useState(false);
const [choXemDapAn, setChoXemDapAn] = useState(false);

const reviewMode = submitted && choXemDapAn;

const [studentResult, setStudentResult] = useState(null);
const [saving, setSaving] = useState(false);

const [loading, setLoading] = useState(true);
const [progress, setProgress] = useState(0);

const [zoomImage, setZoomImage] = useState(null);

const [snackbar, setSnackbar] = useState({
  open: false,
  message: "",
  severity: "info",
});

const [openAlertDialog, setOpenAlertDialog] = useState(false);
const [errorMsg, setErrorMsg] = useState("");
const [notFoundMessage, setNotFoundMessage] = useState("");

const [openTimeDialog, setOpenTimeDialog] = useState(false);

const pdfRef = useRef(null);
const headerBoxRef = useRef(null);

  // Ghi nhận thời điểm bắt đầu
  useEffect(() => {
    if (started && !startTime) {
      setStartTime(Date.now());
    }
  }, [started, startTime]);

  // Đồng hồ đếm ngược
  useEffect(() => {
    if (!started || submitted || !startTime) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [started, submitted, startTime]);

  const [sourceInfo, setSourceInfo] = useState({
    collectionName: "",
    docId: "",
  });

  // ================= WORKSHEET CONFIG =================
  const [worksheetInfo, setWorksheetInfo] = useState({
    title: "PHIẾU HỌC TẬP TRỰC TUYẾN",
    lessonTitle: "",
    subtitle: "(Tích hợp năng lực số)",
    sectionTitle: "BÀI TẬP TRẮC NGHIỆM",
  });

  // ================= STUDENT STATE =================
  const [studentList, setStudentList] = useState([]);

  const [selectedClass, setSelectedClass] = useState(
    String(
      locationState.lop ||
        locationState.selectedClass ||
        locationState.className ||
        locationState.studentClass ||
        ""
    ).trim()
  );

  const [studentClass, setStudentClass] = useState(
    String(
      locationState.lop ||
        locationState.selectedClass ||
        locationState.className ||
        locationState.studentClass ||
        ""
    ).trim()
  );

  const [fullname, setFullname] = useState(
    String(
      locationState.fullname ||
        locationState.studentName ||
        locationState.hoVaTen ||
        locationState.hoTen ||
        ""
    ).trim()
  );

  const [studentId, setStudentId] = useState(
    String(
      locationState.studentId ||
        locationState.maDinhDanh ||
        ""
    ).trim()
  );

  const [selectedStudent, setSelectedStudent] = useState(
    String(
      locationState.fullname ||
        locationState.studentName ||
        locationState.hoVaTen ||
        locationState.hoTen ||
        ""
    ).trim()
  );

  const studentInfo = {
    id: studentId,
    name: selectedStudent || fullname,
    className: studentClass,
    selectedWeek: selectedWeek || 1,
    mon: subject || configData?.mon || "Tin học",
  };

  const resultRef = useRef(null);

  // ================= DATE =================
  const today = new Date();
  const formattedDate = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`;

  // ================= HELPERS =================
  const getStudentFullName = (student) =>
    String(
      student?.hoVaTen ||
        student?.hoTen ||
        student?.fullName ||
        student?.name ||
        ""
    ).trim();

  const handleSingleSelect = (questionId, optionKey) => {
    if (submitted) return;

    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const handleMultipleSelect = (questionId, optionIndex, checked) => {
    if (submitted) return;

    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId])
        ? prev[questionId]
        : [];

      const next = checked
        ? Array.from(new Set([...current, optionIndex]))
        : current.filter((item) => item !== optionIndex);

      return {
        ...prev,
        [questionId]: next,
      };
    });
  };

  const reorder = (list, startIndex, endIndex) => {
    const result = [...list];
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    return result;
  };

  const handleDragEnd = (result, questionId) => {
    if (!result.destination || submitted || !started) return;

    const currentOrder =
      answers[questionId] ??
      questions.find((q) => q.id === questionId)?.options.map((_, i) => i) ??
      [];

    const newOrder = reorder(
      currentOrder,
      result.source.index,
      result.destination.index
    );

    setAnswers((prev) => ({
      ...prev,
      [questionId]: newOrder,
    }));
  };

  const normalizeValue = (value) =>
    typeof value === "object"
      ? value?.text || ""
      : String(value ?? "");

  const ratio = {
    left: 1,
    right: 1,
  };

  // ================= TÍNH ĐIỂM =================
  const getQuestionMax = (question) => {
    if (typeof question.scoreTotal === "number") {
      return question.scoreTotal;
    }

    if (typeof question.perItemScore === "number") {
      const subCount =
        question.type === "truefalse"
          ? Array.isArray(question.correct)
            ? question.correct.length
            : 0
          : question.type === "fillblank"
            ? Array.isArray(question.options)
              ? question.options.length
              : 0
            : question.type === "matching"
              ? Array.isArray(question.correct)
                ? question.correct.length
                : 0
              : question.type === "sort"
                ? Array.isArray(question.correctTexts)
                  ? question.correctTexts.length
                  : 0
                : 1;

      return question.perItemScore * subCount;
    }

    return Number(question.score ?? question.points ?? 1) || 1;
  };

  const maxTotalScore = questions.reduce(
    (sum, question) => sum + getQuestionMax(question),
    0
  );

  const formatElapsedTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // ================= FETCH FIRESTORE DATA =================
  useEffect(() => {
    let isMounted = true;

    const fetchWorksheetData = async () => {
      try {
        setLoading(true);
        setProgress(0);
        setErrorMsg("");
        setNotFoundMessage("");

        // =================================================
        // 1. ĐỌC CONFIG
        // =================================================
        const configSnap = await getDoc(
          doc(db, "CONFIG", "config")
        );

        if (!configSnap.exists()) {
          throw new Error("Không tìm thấy CONFIG/config!");
        }

        const currentConfig = configSnap.data();

        // =================================================
        // ĐỌC HÌNH NỀN PHIẾU HỌC TẬP
        // Đường dẫn: TOOLS/PHIEU_HOC_TAP
        // =================================================
        const headerConfigSnap = await getDoc(
          doc(db, "TOOLS", "PHIEU_HOC_TAP")
        );

        if (!isMounted) return;

        const headerConfig = headerConfigSnap.exists()
          ? headerConfigSnap.data()
          : {};

        setHeaderBackground(
          String(headerConfig.headerBackground || "")
        );

        if (!isMounted) return;

        setConfigData(currentConfig);

        setTimeLeft(
          (Number(currentConfig.timeLimit) || 10) * 60
        );

        const namHoc = currentConfig.namHoc || "";

        // =================================================
        // 2. QUYỀN XEM ĐIỂM VÀ ĐÁP ÁN
        // =================================================
        setChoXemDiem(currentConfig.choXemDiem ?? false);
        setChoXemDapAn(currentConfig.choXemDapAn ?? false);

        setProgress(15);

        // =================================================
        // 3. XÁC ĐỊNH LỚP
        // Ưu tiên lớp trong CONFIG
        // Ví dụ: 4.1 => khối 4
        // =================================================
        const classToUse = String(
          currentConfig.lop ||
            locationState.lop ||
            locationState.selectedClass ||
            locationState.className ||
            locationState.studentClass ||
            studentClass ||
            ""
        ).trim();

        if (!classToUse) {
          throw new Error(
            "Không xác định được lớp học sinh trong CONFIG/config!"
          );
        }

        const gradeMatch = classToUse.match(/\d+/);

        if (!gradeMatch) {
          throw new Error(
            `Không xác định được khối từ lớp ${classToUse}!`
          );
        }

        const grade = gradeMatch[0];

        // =================================================
        // 4. XÁC ĐỊNH TUẦN
        // Ưu tiên config.tuan
        // KHÔNG dùng config.deTuan hoặc config.deTracNghiem
        // =================================================
        const configuredWeek = Number(currentConfig.tuan);

        const fallbackWeek = Number(
          locationState.selectedWeek ??
            locationState.week ??
            locationState.weekValue ??
            locationState.tuan ??
            0
        );

        const weekNumber =
          Number.isInteger(configuredWeek) &&
          configuredWeek >= 1 &&
          configuredWeek <= 35
            ? configuredWeek
            : fallbackWeek;

        if (
          !Number.isInteger(weekNumber) ||
          weekNumber < 1 ||
          weekNumber > 35
        ) {
          throw new Error(
            `Tuần học không hợp lệ: ${weekNumber}. Vui lòng kiểm tra CONFIG/config.tuan!`
          );
        }

        setSelectedWeek(weekNumber);

        // =================================================
        // 5. XÁC ĐỊNH MÔN HỌC
        // =================================================
        const subjectToUse = String(
          currentConfig.mon ||
            locationState.mon ||
            locationState.selectedSubject ||
            locationState.subject ||
            "Tin học"
        ).trim();

        setSubject(subjectToUse);
        setSelectedClass(classToUse);
        setStudentClass(classToUse);

        // =================================================
        // 6. TẠO DOCUMENT ID TỪ LỚP + MÔN + TUẦN
        // Ví dụ:
        // quiz_Lớp 4_Tin học_10
        // =================================================
        const collectionName = "PHIEUHOCTAP";

        const docId = `quiz_Lớp ${grade}_${subjectToUse}_${weekNumber}`;

        setProgress(35);

        // =================================================
        // 7. TẢI ĐỀ TỪ FIRESTORE
        // =================================================
        const docRef = doc(
          db,
          collectionName,
          docId
        );

        const docSnap = await getDoc(docRef);

        if (!isMounted) return;

        if (!docSnap.exists()) {
          throw new Error(
            `Không tìm thấy phiếu học tập!\n` +
              `Lớp: ${classToUse}\n` +
              `Tuần: ${weekNumber}\n` +
              `Môn học: ${subjectToUse}`
          );
        }

        const data = docSnap.data();

        setSourceInfo({
          collectionName,
          docId,
        });

        setProgress(60);

        // =================================================
        // 8. THÔNG TIN HIỂN THỊ
        // =================================================
        setWorksheetInfo({
          title: "PHIẾU HỌC TẬP",
          lessonTitle:
            data.lessonName ||
            data.title ||
            data.lessonTitle ||
            data.subject ||
            subjectToUse,
          subtitle:
            data.subtitle ||
            (data.week
              ? `Tuần ${data.week}`
              : `Năm học ${namHoc}`),
          sectionTitle:
            data.sectionTitle || "BÀI TẬP TRẮC NGHIỆM",
        });

        console.log("Dữ liệu document đề:", data);

        // =================================================
        // 9. XỬ LÝ CÂU HỎI
        // =================================================
        // ===== XỬ LÝ CÂU HỎI =====
        const rawQuestions = Array.isArray(data.questions)
          ? data.questions
          : [];

        processQuestions({
          data,
          buildRuntimeQuestions,
          setQuestions: (processedList) => {
            if (Array.isArray(processedList) && processedList.length > 0) {
              setQuestions(processedList);
            } else if (rawQuestions.length > 0) {
              // Dự phòng nếu processQuestions trả về rỗng
              const fallbackList =
                typeof buildRuntimeQuestions === "function"
                  ? buildRuntimeQuestions(rawQuestions)
                  : rawQuestions;

              setQuestions(
                Array.isArray(fallbackList) && fallbackList.length > 0
                  ? fallbackList
                  : rawQuestions
              );
            } else {
              setQuestions([]);
            }
          },
          setStarted: (val) => {
            setStarted(val ?? rawQuestions.length > 0);
          },
          setProgress,
          setAnswers,
        });

        // Đảm bảo bật started và có câu hỏi nếu processQuestions không set
        if (rawQuestions.length > 0) {
          setStarted(true);
        }

        // =================================================
        // 10. TẢI DANH SÁCH HỌC SINH
        // =================================================
        let list = [];

        if (classToUse) {
          const studentsQuery = query(
            collection(db, "hoc_sinh"),
            where("lop", "==", classToUse)
          );

          const studentsSnap = await getDocs(studentsQuery);

          if (!isMounted) return;

          list = studentsSnap.docs.map((studentDoc) => ({
            id: studentDoc.id,
            ...studentDoc.data(),
          }));

          setStudentList(list);
        } else {
          setStudentList([]);
        }

        // =================================================
        // 11. KHÔI PHỤC TÊN VÀ MÃ HỌC SINH
        // =================================================
        const suppliedName = String(
          fullname ||
            locationState.fullname ||
            locationState.studentName ||
            locationState.hoVaTen ||
            locationState.hoTen ||
            ""
        ).trim();

        const suppliedId = String(
          studentId ||
            locationState.studentId ||
            locationState.maDinhDanh ||
            ""
        ).trim();

        const matchedStudent = list.find((student) => {
          const matchById =
            suppliedId &&
            (String(student.maDinhDanh || "") === suppliedId ||
              String(student.id || "") === suppliedId);

          const matchByName =
            suppliedName &&
            getStudentFullName(student).toLowerCase() ===
              suppliedName.toLowerCase();

          return Boolean(matchById || matchByName);
        });

        if (matchedStudent) {
          const resolvedName =
            getStudentFullName(matchedStudent) || suppliedName;

          const resolvedId =
            matchedStudent.maDinhDanh || matchedStudent.id;

          setFullname(resolvedName);
          setSelectedStudent(resolvedName);
          setStudentId(resolvedId);
        } else if (suppliedName) {
          setFullname(suppliedName);
          setSelectedStudent(suppliedName);
        }

        setProgress(100);
      } catch (error) {
        console.error(
          "Lỗi khi tải đề phiếu học tập từ Firestore:",
          error
        );

        if (isMounted) {
          setQuestions([]);
          setErrorMsg(
            error.message || "Không tải được đề từ Firestore."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchWorksheetData();

    return () => {
      isMounted = false;
    };
  }, []);

  const mapHocKyToDocKey = (hocKy) => {
    switch (hocKy) {
      case "Giữa kỳ I":
        return "GKI";
      case "Cuối kỳ I":
        return "CKI";
      case "Giữa kỳ II":
        return "GKII";
      case "Cuối kỳ II":
        return "CN";
      default:
        return hocKy;
    }
  };

  const capitalizeName = (name) => {
    return String(name || "").trim().replace(/\s+/g, " ");
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // ================= SUBMIT PHIẾU HỌC TẬP =================
  const handleSubmit = async () => {
    const totalTime =
      (Number(configData?.timeLimit) || 10) * 60;

    const elapsedSeconds = Math.max(
      0,
      totalTime - timeLeft
    );

    const durationStr = formatElapsedTime(elapsedSeconds);

    if (!selectedStudent || !studentClass || !studentId) {
      setErrorMsg(
        "Thiếu thông tin học sinh. Vui lòng kiểm tra họ tên, lớp và mã học sinh!"
      );
      return;
    }

    if (!questions.length) {
      setErrorMsg("Không có câu hỏi để nộp!");
      return;
    }

    setErrorMsg("");

    // Tính điểm
    let totalScore = 0;

    questions.forEach((question) => {
      const answer = answers[question.id];
      const correct = question.correct;

      if (answer === undefined || answer === null) return;

      let isCorrect = false;

      switch (question.type) {
        case "single": {
          const selected = Array.isArray(answer)
            ? answer[0]
            : answer;

          isCorrect = Array.isArray(correct)
            ? correct.includes(Number(selected))
            : Number(correct) === Number(selected);

          break;
        }

        case "multiple":
        case "image": {
          const selected = Array.isArray(answer)
            ? answer.map(Number)
            : [Number(answer)];

          const expected = Array.isArray(correct)
            ? correct.map(Number)
            : [Number(correct)];

          isCorrect =
            selected.length === expected.length &&
            selected.every((value) =>
              expected.includes(value)
            );

          break;
        }

        case "matching": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(correct) &&
            answer.length === correct.length &&
            answer.every(
              (value, index) =>
                Number(value) === Number(correct[index])
            );

          break;
        }

        case "truefalse": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(correct) &&
            answer.length === correct.length &&
            answer.every((value, index) => {
              const originalIndex =
                question.initialOrder?.[index] ?? index;

              return value === correct[originalIndex];
            });

          break;
        }

        case "sort": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(question.options) &&
            Array.isArray(question.correctTexts) &&
            answer.length === question.correctTexts.length &&
            answer.every(
              (optionIndex, index) =>
                question.options[optionIndex] ===
                question.correctTexts[index]
            );

          break;
        }

        case "fillblank": {
          const correctAnswers = Array.isArray(question.options)
            ? question.options
            : [];

          isCorrect =
            Array.isArray(answer) &&
            answer.length === correctAnswers.length &&
            correctAnswers.every((item, index) => {
              const correctText =
                typeof item === "object"
                  ? item?.text
                  : item;

              return (
                String(answer[index] ?? "").trim().toLowerCase() ===
                String(correctText ?? "").trim().toLowerCase()
              );
            });

          break;
        }

        default:
          break;
      }

      if (isCorrect) {
        totalScore += getQuestionMax(question);
      }
    });

    // 1. Hiển thị kết quả
    setScore(totalScore);
    setSubmitted(true);

    // 2. Bật trạng thái đang lưu
    setSaving(true);

    // 3. Lưu kết quả
    handleSubmitQuizPHT({
      studentName: selectedStudent,
      studentClass,
      studentId,
      studentInfo,
      totalScore,
      maxTotalScore,

      questions,
      answers,

      db,
      config: configData,
      configData,
      selectedWeek,
      startTime,
      durationStr,

      setStudentResult,
      setSnackbar,
      setSaving,
      setSubmitted,
      setOpenAlertDialog,
      setUnansweredQuestions,

      getQuestionMax,
      capitalizeName,
      formatTime,

      setOpenResultDialog: () => {},
    }).catch((error) => {
      console.error("Lỗi lưu phiếu học tập:", error);
    });

    // 4. Hiệu ứng khi đạt điểm tối đa
    if (totalScore === maxTotalScore) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }

    // 5. Cuộn đến phần kết quả
    setTimeout(() => {
      resultRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 100);
  };

  // Tự động nộp bài khi hết thời gian
  useEffect(() => {
    if (started && !submitted && timeLeft === 0) {
      handleSubmit();
    }
  }, [timeLeft, started, submitted]);

  // ================= RESET =================
  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
    setScore(0);
    setErrorMsg("");
  };

  // ================= RENDER =================
  const answeredCount = Object.values(answers || {}).filter((val) => {
    if (Array.isArray(val)) return val.length > 0;
    return val !== undefined && val !== null && String(val).trim() !== "";
  }).length;

  const timeLimitMinutes = Math.max(
    1,
    Math.round((Number(configData?.timeLimit) || 600) / (Number(configData?.timeLimit) > 120 ? 60 : 1))
  );

  // ======================================================
  // XUẤT FILE PDF
  // ======================================================

  const showMessage = useCallback((message, severity = "info") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  }, []);

  const handleExportPDF = useCallback(async () => {
    try {
      if (!questions || questions.length === 0) {
        showMessage("Không có câu hỏi để xuất PDF.", "warning");
        return;
      }

      await exportPhieuHocTapPDF({
        headerElement: headerBoxRef.current,
        questions,
        worksheetInfo,
        selectedWeek,
      });
    } catch (error) {
      console.error("Lỗi xuất PDF:", error);
      showMessage("Không thể xuất file PDF.", "error");
    }
  }, [
    questions,
    worksheetInfo,
    selectedWeek,
    showMessage,
  ]);

  return (
    <Box
      id="quiz-container"
      sx={{
        width: "100%",
        maxWidth: 1000,
        mx: "auto",
        p: { xs: 1.5, md: 3 },
        pb: { xs: 12, md: 11 },
        boxSizing: "border-box",
        overflow: "visible",
        position: "relative",
        fontFamily: "'Nunito', sans-serif",
      }}
    >
      {/* TIÊU ĐỀ PHIẾU & THÔNG TIN HỌC SINH (STICKY) */}
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          backgroundColor: "#fff",
          borderRadius: "16px",
          overflow: "visible",
          border: "1px solid #e2e8f0",
          boxShadow: "0 5px 15px rgba(0,0,0,0.10)",
          position: "sticky",
          top: 0,
          zIndex: 1100,
          mb: 2,
        }}
      >
        {/* HEADER */}
        <Box
          ref={headerBoxRef}
          sx={{
            position: "relative",
            overflow: "hidden",
            isolation: "isolate",

            // Hình nền lấy từ TOOLS/PHIEU_HOC_TAP
            backgroundImage: headerBackground
              ? `linear-gradient(rgba(0, 65, 110, 0.25), rgba(0, 65, 110, 0.25)), url("${headerBackground}")`
              : "linear-gradient(120deg, #38bdf8 0%, #0288cc 50%, #0ea5e9 100%)",

            backgroundSize: headerBackground ? "cover" : "200% 200%",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",

            // Chỉ chạy hiệu ứng chuyển màu khi dùng nền mặc định
            animation: headerBackground
              ? "none"
              : "headerGradientMove 10s ease infinite",

            color: "#fff",
            textAlign: "center",
            px: { xs: 2, sm: 4 },
            py: { xs: 1.5, sm: 2.2 },
            borderRadius: "14px",
            boxShadow: "0 5px 16px rgba(2, 136, 204, 0.2)",
            color: "#fff",
            textAlign: "center",
            px: { xs: 2, sm: 4 },
            py: { xs: 1.5, sm: 2.2 },
            borderRadius: "14px",
            boxShadow: "0 5px 16px rgba(2, 136, 204, 0.2)",
            "@keyframes headerGradientMove": {
              "0%": { backgroundPosition: "0% 50%" },
              "50%": { backgroundPosition: "100% 50%" },
              "100%": { backgroundPosition: "0% 50%" },
            },
            "@keyframes headerTitleIn": {
              "0%": { opacity: 0, transform: "translateY(12px)" },
              "100%": { opacity: 1, transform: "translateY(0)" },
            },
            "@keyframes headerLineIn": {
              "0%": { opacity: 0, transform: "scaleX(0)" },
              "100%": { opacity: 1, transform: "scaleX(1)" },
            },
            "@keyframes headerDecorationFloat": {
              "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
              "50%": { transform: "translateY(9px) rotate(5deg)" },
            },
            "@keyframes headerDiamond": {
              "0%, 100%": { transform: "rotate(45deg) scale(1)" },
              "50%": { transform: "rotate(135deg) scale(1.15)" },
            },
            "@media (prefers-reduced-motion: reduce)": {
              "& *": { animation: "none !important" },
            },
          }}
        >
          {/* HOA VĂN GÓC TRÁI */}
          <Box
            sx={{
              position: "absolute",
              zIndex: -1,
              top: -65,
              left: -45,
              width: 190,
              height: 190,
              border: "2px solid rgba(255,255,255,0.20)",
              borderRadius: "50%",
              boxShadow:
                "0 0 0 18px rgba(255,255,255,0.07), 0 0 0 38px rgba(255,255,255,0.05)",
              animation: "headerDecorationFloat 7s ease-in-out infinite",
            }}
          />

          {/* HOA VĂN GÓC PHẢI */}
          <Box
            sx={{
              position: "absolute",
              zIndex: -1,
              top: -35,
              right: -25,
              width: 150,
              height: 150,
              transform: "rotate(35deg)",
              border: "2px solid rgba(255,255,255,0.20)",
              borderRadius: "28px",
              boxShadow: "0 0 0 16px rgba(255,255,255,0.06)",
              animation: "headerDecorationFloat 8s ease-in-out infinite",
              animationDelay: "0.5s",
            }}
          />

          {/* CÁC CHẤM TRANG TRÍ */}
          <Box
            sx={{
              position: "absolute",
              zIndex: -1,
              bottom: 18,
              left: { xs: 22, sm: 65 },
              width: 9,
              height: 9,
              borderRadius: "50%",
              backgroundColor: "#fef08a",
              boxShadow:
                "22px -14px 0 rgba(255,255,255,0.55), 44px 0 0 rgba(255,255,255,0.35)",
            }}
          />

          <Box
            sx={{
              position: "absolute",
              zIndex: -1,
              top: 25,
              right: { xs: 35, sm: 100 },
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: "#fde68a",
              boxShadow:
                "18px 15px 0 rgba(255,255,255,0.5), 35px -5px 0 rgba(255,255,255,0.3)",
            }}
          />

          {/* NỘI DUNG TIÊU ĐỀ */}
          <Box sx={{ position: "relative", zIndex: 1 }}>
            <Typography
              sx={{
                fontSize: { xs: 17, sm: 24 },
                fontWeight: 900,
                letterSpacing: { xs: 0.2, sm: 0.6 },
                textTransform: "uppercase",
                lineHeight: 1.25,
                color: "#ffffff",
                textShadow: "0 2px 3px rgba(0,60,100,0.15)",
                animation: "headerTitleIn 800ms ease both",
              }}
            >
              {worksheetInfo.title}
            </Typography>

            {/* DẢI TRANG TRÍ */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 0.8,
                my: { xs: 0.8, sm: 1.1 },
                animation: "headerLineIn 900ms ease both",
                animationDelay: "200ms",
              }}
            >
              <Box
                sx={{
                  width: 28,
                  height: 2,
                  backgroundColor: "rgba(255,255,255,0.65)",
                  borderRadius: 2,
                }}
              />
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  backgroundColor: "#fde68a",
                  transform: "rotate(45deg)",
                  borderRadius: "2px",
                  animation: "headerDiamond 3s ease-in-out infinite",
                }}
              />
              <Box
                sx={{
                  width: 28,
                  height: 2,
                  backgroundColor: "rgba(255,255,255,0.65)",
                  borderRadius: 2,
                }}
              />
            </Box>

            {/* TÊN BÀI HỌC */}
            {worksheetInfo.lessonTitle && (
              <Typography
                sx={{
                  fontSize: { xs: 15, sm: 20 },
                  fontWeight: 900,
                  color: "#fff3b0",
                  textTransform: "uppercase",
                  lineHeight: 1.3,
                  textShadow: "0 2px 3px rgba(0,60,100,0.18)",
                  overflowWrap: "anywhere",
                  animation: "headerTitleIn 900ms ease both",
                  animationDelay: "300ms",
                }}
              >
                {worksheetInfo.lessonTitle}
              </Typography>
            )}

            {/* HÀNG CHIP CHỨC NĂNG TRÊN HEADER */}
            <Box
              sx={{
                position: "relative",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                mt: { xs: 1, sm: 1.3 },
                minHeight: { xs: 34, sm: 38 },
              }}
            >
              {/* CHIP ĐỒNG HỒ */}
              {/*<Chip
                icon={<AccessTimeIcon />}
                label={
                  started || submitted
                    ? formatElapsedTime(timeLeft)
                    : `${timeLimitMinutes} phút`
                }
                sx={{
                  height: { xs: 34, sm: 38 },
                  fontSize: { xs: 15, sm: 17 },
                  fontWeight: 900,
                  color: "#fff",
                  backgroundColor: started
                    ? "#dc2626"
                    : "rgba(255,255,255,0.22)",
                  border: "1.5px solid rgba(255,255,255,0.75)",
                  borderRadius: "10px",
                  boxShadow: "0 2px 7px rgba(0,0,0,0.15)",
                  "& .MuiChip-icon": {
                    color: "#fff",
                    fontSize: { xs: 19, sm: 21 },
                    ml: 0.8,
                  },
                  "& .MuiChip-label": {
                    px: { xs: 1, sm: 1.3 },
                  },
                }}
              />*/}

              {/* CÁC CHIP BÊN PHẢI (DESKTOP) */}
              <Box
                sx={{
                  position: "absolute",
                  right: 0,
                  display: { xs: "none", sm: "flex" },
                  alignItems: "center",
                  gap: 0.7,
                }}
              >
                <Chip
                  icon={<SettingsIcon />}
                  label="Cấu hình"
                  clickable
                  disabled={started && !submitted}
                  onClick={() => setOpenTimeDialog?.(true)}
                  sx={{
                    height: 32,
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#fff",
                    backgroundColor: "rgba(255,255,255,0.20)",
                    border: "1px solid rgba(255,255,255,0.65)",
                    borderRadius: "8px",
                    "& .MuiChip-icon": {
                      color: "#fff",
                      fontSize: 17,
                      ml: 0.6,
                    },
                    "& .MuiChip-label": {
                      px: 0.8,
                    },
                    "&:hover": {
                      backgroundColor: "rgba(255,255,255,0.35)",
                    },
                  }}
                />

                <Chip
                  icon={<PictureAsPdfRoundedIcon />}
                  label="Xuất PDF"
                  clickable
                  onClick={() => handleExportPDF?.()}
                  sx={{
                    height: 32,
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#fff",
                    backgroundColor: "rgba(255,255,255,0.20)",
                    border: "1px solid rgba(255,255,255,0.65)",
                    borderRadius: "8px",
                    "& .MuiChip-icon": {
                      color: "#fff",
                      fontSize: 17,
                      ml: 0.6,
                    },
                    "& .MuiChip-label": {
                      px: 0.8,
                    },
                    "&:hover": {
                      backgroundColor: "rgba(255,255,255,0.35)",
                    },
                  }}
                />
              </Box>
            </Box>

            {/* CÁC CHIP CHỨC NĂNG TRÊN ĐIỆN THOẠI */}
            <Box
              sx={{
                display: { xs: "flex", sm: "none" },
                justifyContent: "center",
                alignItems: "center",
                gap: 0.7,
                mt: 0.8,
                flexWrap: "wrap",
              }}
            >
              <Chip
                icon={<SettingsIcon />}
                label="Cấu hình"
                clickable
                disabled={started && !submitted}
                onClick={() => setOpenTimeDialog?.(true)}
                sx={{
                  height: 28,
                  fontSize: 10,
                  fontWeight: 800,
                  color: "#fff",
                  backgroundColor: "rgba(255,255,255,0.20)",
                  border: "1px solid rgba(255,255,255,0.65)",
                  borderRadius: "8px",
                  "& .MuiChip-icon": {
                    color: "#fff",
                    fontSize: 15,
                    ml: 0.6,
                  },
                  "& .MuiChip-label": {
                    px: 0.7,
                  },
                }}
              />

              <Chip
                icon={<PictureAsPdfRoundedIcon />}
                label="Xuất PDF"
                clickable
                onClick={() => handleExportPDF?.()}
                sx={{
                  height: 28,
                  fontSize: 10,
                  fontWeight: 800,
                  color: "#fff",
                  backgroundColor: "rgba(255,255,255,0.20)",
                  border: "1px solid rgba(255,255,255,0.65)",
                  borderRadius: "8px",
                  "& .MuiChip-icon": {
                    color: "#fff",
                    fontSize: 15,
                    ml: 0.6,
                  },
                  "& .MuiChip-label": {
                    px: 0.7,
                  },
                }}
              />
            </Box>
          </Box>
        </Box>

        {/* THÔNG TIN HỌC SINH, LỚP, NGÀY & ĐỒNG HỒ */}
        <Box
          sx={{
            backgroundColor: "#f8fafc",
            px: { xs: 1.5, sm: 2.5 },
            py: 1.25,
            borderTop: "1px solid #e2e8f0",
            borderBottomLeftRadius: "16px",
            borderBottomRightRadius: "16px",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            flexWrap: "wrap",
          }}
        >
          {/* HỌ VÀ TÊN HS */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              backgroundColor: "#ffffff",
              border: "1.5px solid #e0f2fe",
              borderRadius: "12px",
              px: 1.5,
              py: 0.65,
              width: { xs: "100%", sm: "auto" },
            }}
          >
            <Box
              sx={{
                backgroundColor: "#e0f2fe",
                color: "#0284c7",
                width: 28,
                height: 28,
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <PersonIcon sx={{ fontSize: 18 }} />
            </Box>

            <Typography
              sx={{
                fontSize: 13.5,
                fontWeight: 800,
                color: "#64748b",
                whiteSpace: "nowrap",
              }}
            >
              Họ và tên HS:
            </Typography>

            <Typography
              sx={{
                color: "#0369a1",
                fontWeight: 900,
                fontSize: 14.5,
                whiteSpace: "nowrap",
              }}
            >
              {fullname || "Chưa xác định"}
            </Typography>
          </Box>

          {/* LỚP, NGÀY & THỜI GIAN */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              flexWrap: "wrap",
              justifyContent: { xs: "space-between", sm: "flex-end" },
              width: { xs: "100%", sm: "auto" },
            }}
          >
            {/* LỚP */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.8,
                backgroundColor: "#ffffff",
                border: "1.5px solid #fef3c7",
                borderRadius: "12px",
                px: 1.4,
                py: 0.65,
              }}
            >
              <SchoolIcon sx={{ fontSize: 18, color: "#d97706" }} />
              <Typography sx={{ fontSize: 13.5, fontWeight: 800, color: "#64748b" }}>
                Lớp:
              </Typography>
              <Typography sx={{ color: "#b45309", fontWeight: 900, fontSize: 14.5 }}>
                {studentClass || "---"}
              </Typography>
            </Box>

            {/* NGÀY */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.8,
                backgroundColor: "#ffffff",
                border: "1.5px solid #e2e8f0",
                borderRadius: "12px",
                px: 1.4,
                py: 0.65,
              }}
            >
              <CalendarMonthIcon sx={{ fontSize: 18, color: "#475569" }} />
              <Typography sx={{ fontSize: 13.5, fontWeight: 800, color: "#64748b" }}>
                Ngày:
              </Typography>
              <Typography sx={{ color: "#334155", fontWeight: 900, fontSize: 13.5 }}>
                {formattedDate}
              </Typography>
            </Box>

            {/* ĐỒNG HỒ */}
            {started && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.8,
                  backgroundColor: submitted ? "#ffffff" : "#fef2f2",
                  border: "1.5px solid #fecaca",
                  borderRadius: "12px",
                  px: 1.4,
                  py: 0.65,
                }}
              >
                <AccessTimeIcon
                  sx={{ fontSize: 18, color: submitted ? "#64748b" : "#dc2626" }}
                />
                <Typography
                  sx={{
                    color: submitted ? "#64748b" : "#dc2626",
                    fontWeight: 900,
                    fontSize: 14.5,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatElapsedTime(timeLeft)}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Paper>

      {/* THÔNG BÁO LỖI / ĐANG TẢI */}
      {errorMsg && (
        <Box
          sx={{
            mb: 2,
            p: 2,
            backgroundColor: "#ffe4e6",
            border: "1px solid #fda4af",
            color: "#9f1239",
            borderRadius: 2,
            fontWeight: 700,
            fontSize: 14,
            whiteSpace: "pre-line",
          }}
        >
          ⚠️ {errorMsg}
        </Box>
      )}

      <QuizLoading loading={loading} progress={progress} />

      {/* DANH SÁCH CÂU HỎI */}
      {!loading && (
        <Paper
          elevation={2}
          sx={{
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              background: "linear-gradient(135deg, #ed6c02, #ff9800)",
              color: "#fff",
              px: 2,
              py: 1.5,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <TaskAltIcon />
            <Typography fontWeight={900} fontSize={18}>
              {worksheetInfo.sectionTitle}
            </Typography>
          </Box>

          <Box sx={{ p: { xs: 1.5, md: 3 } }}>
            {!questions.length ? (
              <Typography textAlign="center" color="text.secondary" py={5}>
                Chưa có câu hỏi trong phiếu học tập.
              </Typography>
            ) : (
              questions.map((question, index) => (
                <Box key={question.id || index} mb={3}>
                  <QuizQuestion
                    loading={loading}
                    currentQuestion={question}
                    currentIndex={index}
                    answers={answers}
                    setAnswers={setAnswers}
                    setQuestions={setQuestions}
                    submitted={submitted}
                    started={started}
                    choXemDapAn={choXemDapAn || reviewMode}
                    setZoomImage={setZoomImage}
                    handleSingleSelect={handleSingleSelect}
                    handleMultipleSelect={handleMultipleSelect}
                    handleDragEnd={handleDragEnd}
                    reorder={reorder}
                    normalizeValue={normalizeValue}
                    ratio={ratio}
                  />
                </Box>
              ))
            )}
          </Box>
        </Paper>
      )}

      {/* THÔNG BÁO SAU KHI NỘP BÀI */}
      {submitted && (
        <Paper
          ref={resultRef}
          elevation={3}
          sx={{
            mt: 3,
            p: 3,
            borderRadius: 3,
            textAlign: "center",
            border: "1px solid #bbdefb",
          }}
        >
          <Typography fontWeight={900} color="primary" fontSize={22}>
            KẾT QUẢ BÀI LÀM
          </Typography>

          {choXemDiem && (
            <Typography
              fontWeight={900}
              fontSize={36}
              color="error.main"
              mt={1}
            >
              {score} / {maxTotalScore}
            </Typography>
          )}

          <Typography color="text.secondary" mt={1}>
            {answeredCount}/{questions.length} câu đã trả lời
          </Typography>

          {saving && (
            <Typography
              mt={1}
              fontSize={13}
              fontWeight={700}
              color="success.main"
            >
              Đang lưu kết quả...
            </Typography>
          )}
        </Paper>
      )}

      {/* THANH ĐIỀU KHIỂN CỐ ĐỊNH CUỐI MÀN HÌNH */}
      {!loading && questions.length > 0 && (
        <Box
          sx={{
            position: "fixed",
            bottom: { xs: 5, sm: 10 },
            left: 0,
            right: 0,
            zIndex: 1200,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            px: 1.5,
            py: 0.7,
            backgroundColor: "transparent",
          }}
        >
          <Box
            sx={{
              width: "100%",
              maxWidth: 1100,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 1,
            }}
          >
            {!submitted ? (
              <Button
                variant="contained"
                color="success"
                startIcon={<AssignmentTurnedInRoundedIcon />}
                onClick={handleSubmit}
                disabled={saving}
                sx={{
                  minWidth: { xs: "100%", sm: 180 },
                  py: 0.8,
                  borderRadius: 2,
                  fontWeight: 800,
                  fontSize: 13.5,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                }}
              >
                NỘP BÀI
              </Button>
            ) : (
              <Button
                variant="outlined"
                color="primary"
                startIcon={<RestartAltIcon sx={{ fontSize: 17 }} />}
                onClick={handleReset}
                sx={{
                  backgroundColor: "#fff",
                  minWidth: { xs: "100%", sm: 190 },
                  py: 0.75,
                  borderRadius: 2,
                  fontWeight: 800,
                  fontSize: 13.5,
                }}
              >
                LÀM LẠI
              </Button>
            )}
          </Box>
        </Box>
      )}

      {/* DIALOG PHÓNG TO HÌNH ẢNH */}
      {/* DIALOG CẤU HÌNH */}
      <TimeLimitDialog
        open={openTimeDialog}
        onClose={() => setOpenTimeDialog(false)}
        timeLimitMinutes={timeLimitMinutes}
        headerBackground={headerBackground}
        onChangeBackground={setHeaderBackground}
      />

      {/* DIALOG PHÓNG TO HÌNH ẢNH */}
      <ImageZoomDialog
        open={Boolean(zoomImage)}
        image={zoomImage}
        imageUrl={zoomImage}
        onClose={() => setZoomImage(null)}
      />
    </Box>
  );
}
