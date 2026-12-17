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
  Snackbar,
  Alert,
  Divider,
  IconButton,
} from "@mui/material";

// ================= MATERIAL UI ICONS =================
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import AccessTimeIcon from "@mui/icons-material/AccessTime";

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
import BackgroundPHT_Dialog from "../dialog_Tools/BackgroundPHT_Dialog";

import { processQuestions } from "../utils/processQuestions";
import { buildRuntimeQuestions } from "../utils/buildRuntimeQuestions";
import { handleSubmitQuizPHT } from "../utils/submitQuizPHT";
import { exportPhieuHocTapPDF } from "../utils/exportPhieuHocTapPDF";
import WorksheetHeader from "./WorksheetHeader";

export default function PhieuHocTap() {
  const DEFAULT_HEADER_BACKGROUND = "";

  const [headerBackground, setHeaderBackground] = useState(
    DEFAULT_HEADER_BACKGROUND
  );

  const location = useLocation();
  const locationState = location.state || {};

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  // Theo dõi các câu hỏi học sinh đã thực sự tương tác
  const [touchedQuestions, setTouchedQuestions] = useState({});
  // Lưu trạng thái các câu hỏi cần kiểm tra riêng (sắp xếp, ghép đôi...)
  const specialQuestionsRef = useRef(new Set());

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
  const resultRef = useRef(null);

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

  const markQuestionTouched = useCallback((questionId) => {
    if (!questionId) return;
    setTouchedQuestions((prev) =>
      prev[questionId] ? prev : { ...prev, [questionId]: true }
    );
  }, []);

  const isSpecialQuestion = useCallback((question) => {
    if (!question) return false;
    return (
      specialQuestionsRef.current?.has(question.id) ||
      question.type === "sort" ||
      question.type === "matching"
    );
  }, []);

  const handleSetAnswers = useCallback((updater) => {
    setAnswers((prev) => {
      const next =
        typeof updater === "function" ? updater(prev) : updater;

      const changedIds = new Set();
      const allKeys = new Set([
        ...Object.keys(prev || {}),
        ...Object.keys(next || {}),
      ]);

      allKeys.forEach((key) => {
        if (JSON.stringify(prev?.[key]) !== JSON.stringify(next?.[key])) {
          changedIds.add(key);
        }
      });

      if (changedIds.size > 0) {
        setTouchedQuestions((prevTouched) => {
          const updated = { ...prevTouched };
          changedIds.forEach((id) => {
            updated[id] = true;
          });
          return updated;
        });
      }

      return next;
    });
  }, []);

  const handleSingleSelect = (questionId, optionKey) => {
    if (submitted) return;

    markQuestionTouched(questionId);
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const handleMultipleSelect = (questionId, optionIndex, checked) => {
    if (submitted) return;

    markQuestionTouched(questionId);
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
      questions.find((q) => q.id === questionId)?.options?.map((_, i) => i) ??
      [];

    const newOrder = reorder(
      currentOrder,
      result.source.index,
      result.destination.index
    );

    markQuestionTouched(questionId);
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

        // 1. ĐỌC CONFIG
        const configSnap = await getDoc(doc(db, "CONFIG", "config"));

        if (!configSnap.exists()) {
          throw new Error("Không tìm thấy CONFIG/config!");
        }

        const currentConfig = configSnap.data();

        // ĐỌC HÌNH NỀN PHIẾU HỌC TẬP
        const headerConfigSnap = await getDoc(
          doc(db, "TOOLS", "PHIEU_HOC_TAP")
        );

        if (!isMounted) return;

        const headerConfig = headerConfigSnap.exists()
          ? headerConfigSnap.data()
          : {};

        setHeaderBackground(String(headerConfig.headerBackground || ""));

        if (!isMounted) return;

        setConfigData(currentConfig);

        const timeLimitSeconds =
          Math.max(1, Number(currentConfig.timeLimit) || 10) * 60;

        setTimeLeft(timeLimitSeconds);

        const namHoc = currentConfig.namHoc || "";

        // 2. QUYỀN XEM ĐIỂM VÀ ĐÁP ÁN
        setChoXemDiem(currentConfig.choXemDiem ?? false);
        setChoXemDapAn(currentConfig.choXemDapAn ?? false);

        setProgress(15);

        // 3. XÁC ĐỊNH LỚP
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

        // 4. XÁC ĐỊNH TUẦN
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

        // 5. XÁC ĐỊNH MÔN HỌC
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

        // 6. TẠO DOCUMENT ID TỪ LỚP + MÔN + TUẦN
        const collectionName = "PHIEUHOCTAP";
        const docId = `quiz_Lớp ${grade}_${subjectToUse}_${weekNumber}`;

        setProgress(35);

        // 7. TẢI ĐỀ TỪ FIRESTORE
        const docRef = doc(db, collectionName, docId);
        const docSnap = await getDoc(docRef);

        if (!isMounted) return;

        if (!docSnap.exists()) {
          throw new Error(
            `❌ Không tìm thấy Phiếu học tập - ${subjectToUse} - Tuần ${weekNumber}`
          );
        }

        const data = docSnap.data();

        setSourceInfo({
          collectionName,
          docId,
        });

        setProgress(60);

        // 8. THÔNG TIN HIỂN THỊ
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
            (data.week ? `Tuần ${data.week}` : `Năm học ${namHoc}`),
          sectionTitle: data.sectionTitle || "BÀI TẬP TRẮC NGHIỆM",
        });

        // 9. XỬ LÝ CÂU HỎI
        const rawQuestions = Array.isArray(data.questions)
          ? data.questions
          : [];

        processQuestions({
          data,
          buildRuntimeQuestions,
          setQuestions: (processedList) => {
            let finalQuestions = [];

            if (Array.isArray(processedList) && processedList.length > 0) {
              finalQuestions = processedList;
            } else if (rawQuestions.length > 0) {
              const fallbackList =
                typeof buildRuntimeQuestions === "function"
                  ? buildRuntimeQuestions(rawQuestions)
                  : rawQuestions;

              finalQuestions =
                Array.isArray(fallbackList) && fallbackList.length > 0
                  ? fallbackList
                  : rawQuestions;
            }

            specialQuestionsRef.current = new Set(
              finalQuestions
                .filter(
                  (question) =>
                    question.type === "sort" ||
                    question.type === "matching"
                )
                .map((question) => question.id)
            );

            setQuestions(finalQuestions);
          },
          setStarted: (val) => {
            setStarted(val ?? rawQuestions.length > 0);
          },
          setProgress,
          setAnswers,
        });

        if (rawQuestions.length > 0) {
          setStarted(true);
        }

        // 10. TẢI DANH SÁCH HỌC SINH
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

        // 11. KHÔI PHỤC TÊN VÀ MÃ HỌC SINH
        const suppliedName = String(
          fullname ||
            locationState.fullname ||
            locationState.studentName ||
            locationState.hoVaTen ||
            locationState.hoTen ||
            ""
        ).trim();

        const suppliedId = String(
          studentId || locationState.studentId || locationState.maDinhDanh || ""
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

          const resolvedId = matchedStudent.maDinhDanh || matchedStudent.id;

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
          setErrorMsg(error.message || "Không tải được đề từ Firestore.");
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
      Math.max(1, Number(configData?.timeLimit) || 10) * 60;

    const elapsedSeconds = Math.max(0, totalTime - timeLeft);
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

    let totalScore = 0;

    questions.forEach((question) => {
      const answer = answers[question.id];
      const correct = question.correct;

      if (answer === undefined || answer === null) return;

      let isCorrect = false;

      switch (question.type) {
        case "single": {
          const selected = Array.isArray(answer) ? answer[0] : answer;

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
            selected.every((value) => expected.includes(value));

          break;
        }

        case "matching": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(correct) &&
            answer.length === correct.length &&
            answer.every(
              (value, index) => Number(value) === Number(correct[index])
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
                question.options[optionIndex] === question.correctTexts[index]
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
                typeof item === "object" ? item?.text : item;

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

    setScore(totalScore);
    setSubmitted(true);
    setSaving(true);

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

    if (totalScore === maxTotalScore) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }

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
    setTouchedQuestions({});
    setSubmitted(false);
    setScore(0);
    setErrorMsg("");
  };

  // ================= TRẠNG THÁI ĐÃ LÀM CÂU HỎI =================
  const isQuestionCompleted = (question) => {
    const value = answers?.[question.id];
    const hasTouched = Boolean(touchedQuestions?.[question.id]);

    // Với các dạng khởi tạo sẵn giá trị (sắp xếp, ghép đôi...), chỉ tính đã làm khi đã tương tác
    if (isSpecialQuestion(question)) {
      return hasTouched;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    return (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    );
  };

  const answeredCount = questions.filter((question) =>
    isQuestionCompleted(question)
  ).length;

  const timeLimitMinutes = Math.max(
    1,
    Math.round(
      (Number(configData?.timeLimit) || 600) /
        (Number(configData?.timeLimit) > 120 ? 60 : 1)
    )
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
  }, [questions, worksheetInfo, selectedWeek, showMessage]);

  return (
    <Box
      id="quiz-container"
      sx={{
        width: "100%",
        maxWidth: 1400,
        mx: "auto",
        p: { xs: 1.5, md: 3 },
        pb: 3,
        boxSizing: "border-box",
        overflow: "visible",
        position: "relative",
        fontFamily: "'Nunito', sans-serif",
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "minmax(0, 1fr) 250px",
          },
          gap: 2,
          alignItems: "start",
        }}
      >
        {/* CỘT TRÁI: PHIẾU HỌC TẬP */}
        <Box sx={{ minWidth: 0 }}>
          {/* TIÊU ĐỀ PHIẾU & THÔNG TIN HỌC SINH */}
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
            <WorksheetHeader
              headerBoxRef={headerBoxRef}
              headerBackground={headerBackground}
              worksheetInfo={worksheetInfo}
              started={started}
              submitted={submitted}
              setOpenTimeDialog={setOpenTimeDialog}
              handleExportPDF={handleExportPDF}
            />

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
                  justifyContent: {
                    xs: "space-between",
                    sm: "flex-end",
                  },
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

                  <Typography
                    sx={{
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: "#64748b",
                    }}
                  >
                    Lớp:
                  </Typography>

                  <Typography
                    sx={{
                      color: "#b45309",
                      fontWeight: 900,
                      fontSize: 14.5,
                    }}
                  >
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
                  <CalendarMonthIcon
                    sx={{ fontSize: 18, color: "#475569" }}
                  />

                  <Typography
                    sx={{
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: "#64748b",
                    }}
                  >
                    Ngày:
                  </Typography>

                  <Typography
                    sx={{
                      color: "#334155",
                      fontWeight: 900,
                      fontSize: 13.5,
                    }}
                  >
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
                      sx={{
                        fontSize: 18,
                        color: submitted ? "#64748b" : "#dc2626",
                      }}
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

          {/* LOADING */}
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
                  <Typography
                    textAlign="center"
                    color="text.secondary"
                    py={5}
                  >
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
                        setAnswers={handleSetAnswers}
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
        </Box>

        {/* CỘT PHẢI: ĐIỀU KHIỂN VÀ KẾT QUẢ */}
        {!loading && questions.length > 0 && (
          <Box
            sx={{
              position: { xs: "relative", md: "fixed" },
              top: { md: 24 },
              right: {
                md: "max(24px, calc((100vw - 1400px) / 2 + 24px))",
              },
              width: { xs: "100%", md: 250 },
              maxHeight: { md: "calc(100vh - 48px)" },
              overflowY: "auto",
              overflowX: "hidden",
              display: "flex",
              flexDirection: "column",
              gap: 2,
              zIndex: 100,
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": {
                display: "none",
              },
              mt: 5,
            }}
          >
            {/* ĐIỀU KHIỂN BÀI LÀM */}
            <Paper
              elevation={2}
              sx={{
                p: 2,
                borderRadius: 2,
                border: "1px solid #e2e8f0",
              }}
            >
              <Typography
                fontWeight="bold"
                textAlign="center"
                mb={2}
                fontSize="1.1rem"
                color="#0d47a1"
                sx={{
                  userSelect: "none",
                  cursor: "default",
                }}
              >
                Câu hỏi
              </Typography>

              <Divider sx={{ mt: -1, mb: 2.5, bgcolor: "#e0e0e0" }} />

              {/* GRID Ô SỐ CÂU HỎI */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(5, 1fr)",
                  gap: 1.2,
                  justifyItems: "center",
                  mb: !submitted ? 2 : 0,
                }}
              >
                {questions.map((question, index) => {
                  const isAnswered = isQuestionCompleted(question);

                  return (
                    <IconButton
                      key={question.id || index}
                      disableRipple
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        bgcolor: isAnswered ? "#bbdefb" : "#eeeeee",
                        color: "#0d47a1",
                        border: "1px solid transparent",
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: isAnswered ? "#bbdefb" : "#eeeeee",
                        },
                      }}
                    >
                      {index + 1}
                    </IconButton>
                  );
                })}
              </Box>

              {/* CHÚ THÍCH */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 2,
                  mt: 3,
                  mb: 2,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor: "#bbdefb",
                    }}
                  />
                  <Typography fontSize={11}>Đã làm</Typography>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor: "#eeeeee",
                    }}
                  />
                  <Typography fontSize={11}>Chưa làm</Typography>
                </Box>
              </Box>

              {!submitted ? (
                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleSubmit}
                  disabled={
                    saving ||
                    questions.length === 0 ||
                    answeredCount !== questions.length
                  }
                  sx={{
                    mt: 1,
                    textTransform: "none",
                    fontWeight: 500,
                    fontSize: "0.875rem",
                    borderRadius: 1,
                    boxShadow: "none",
                  }}
                >
                  Nộp bài
                </Button>
              ) : (
                <Button
                  fullWidth
                  variant="outlined"
                  color="primary"
                  startIcon={<RestartAltIcon sx={{ fontSize: 17 }} />}
                  onClick={handleReset}
                  sx={{
                    mt: 1,
                    py: 1.1,
                    borderRadius: 2,
                    fontWeight: 900,
                    fontSize: 14,
                    backgroundColor: "#fff",
                  }}
                >
                  LÀM LẠI
                </Button>
              )}
            </Paper>

            {/* KẾT QUẢ BÀI LÀM */}
            {submitted && (
              <Paper
                ref={resultRef}
                elevation={3}
                sx={{
                  p: 2.5,
                  borderRadius: 3,
                  textAlign: "center",
                  border: "1px solid #bbdefb",
                  backgroundColor: "#f8fbff",
                }}
              >
                <Typography
                  fontWeight={900}
                  color="primary"
                  fontSize={19}
                >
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

                <Typography color="text.secondary" mt={1} fontSize={14}>
                  {answeredCount}/{questions.length} câu đã trả lời
                </Typography>

                {saving && (
                  <Typography
                    mt={1.5}
                    fontSize={13}
                    fontWeight={700}
                    color="success.main"
                  >
                    Đang lưu kết quả...
                  </Typography>
                )}
              </Paper>
            )}
          </Box>
        )}
      </Box>

      {/* DIALOG CẤU HÌNH HÌNH NỀN */}
      <BackgroundPHT_Dialog
        open={openTimeDialog}
        onClose={() => setOpenTimeDialog(false)}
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

      {/* THÔNG BÁO LỖI */}
      <Snackbar
        open={Boolean(errorMsg)}
        autoHideDuration={3000}
        onClose={() => setErrorMsg("")}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          onClose={() => setErrorMsg("")}
          severity="error"
          variant="filled"
          sx={{
            width: "100%",
            whiteSpace: "pre-line",
          }}
        >
          {errorMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
}