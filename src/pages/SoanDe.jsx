
// ================= REACT =================
import React, { useState, useEffect, useRef } from "react";

// ================= MUI =================
import {
  Box,
  Typography,
  Button,
  Stack,
  IconButton,
  Snackbar,
  Alert,
  Card,
  Tooltip,
} from "@mui/material";

import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";
import UploadFileIcon from "@mui/icons-material/UploadFile";

// ================= FIREBASE =================
import {
  collection,
  getDocs,
  doc,
  getDoc,
  deleteDoc,
} from "firebase/firestore";

import { db } from "../firebase";

// ================= CONTEXT =================
import { useConfig } from "../context/ConfigContext";
import { useTracNghiem } from "../context/TracNghiemContext";

// ================= COMPONENTS =================
import QuestionCard from "../Types/questions/QuestionCard";

// ================= DIALOGS =================
import ExportDialog from "../dialog/ExportDialog";
import OpenExamDialog from "../dialog/OpenExamDialog";
import ExamDeleteConfirmDialog from "../dialog/ExamDeleteConfirmDialog";
import ImportSourceDialog from "../dialog/ImportSourceDialog";

import ImportModeDialog from "../dialog/ImportModeDialog";
import DeleteQuestionDialog from "../dialog/DeleteQuestionDialog";
import ExportSourceDialog from "../dialog/ExportSourceDialog";

// ================= UTILS =================
import { saveAllQuestions } from "../utils/saveAllQuestions";
import { uploadImageToCloudinary } from "../utils/uploadCloudinary";
import { handleImportQuiz } from "../utils/importQuizJson";
import { handleConfirmExportQuiz } from "../utils/exportQuizJson";
import { handleImportWordQuiz } from "../utils/importWordQuiz";
import { normalizeFirestoreQuiz } from "../utils/normalizeFirestoreQuiz";
import { exportQuestionsToWord } from "../utils/exportQuizWORD";
import { createHandleOpenSelectedDoc } from "../utils/handleOpenSelectedDoc";
import ExamFilterToolbar from "../components/ExamFilterToolbar";

// ================= LIBS =================
import * as mammoth from "mammoth/mammoth.browser";

export default function SoanDe() {
  // ================= CONTEXT =================
  const { config, setConfig } = useConfig();
  const { config: quizConfig, updateConfig: updateQuizConfig } = useTracNghiem();

  // ================= LOCAL STORAGE =================
  const savedConfig = JSON.parse(localStorage.getItem("teacherConfig") || "{}");

  // ================= FILTER =================
  const [filterClass, setFilterClass] = useState("Lớp 4");
  const [filterYear, setFilterYear] = useState("2026-2027");
  const [semester, setSemester] = useState("Giữa kỳ I");

  // ================= EXAM CONFIG =================
  const [selectedClass, setSelectedClass] = useState(savedConfig.selectedClass || "");
  const [selectedSubject, setSelectedSubject] = useState(savedConfig.selectedSubject || "");
  const [schoolYear, setSchoolYear] = useState(savedConfig.schoolYear || "2026-2027");
  const [examLetter, setExamLetter] = useState(savedConfig.examLetter || "");

  const [examType, setExamType] = useState(
    localStorage.getItem("teacherExamType") || "baitaptuan"
  );

  const [dialogExamType, setDialogExamType] = useState("");

  // ================= DOCUMENT / DATA =================
  const [docList, setDocList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isEditingNewDoc, setIsEditingNewDoc] = useState(true);
  const [importData, setImportData] = useState([]);
  const [lessonInput, setLessonInput] = useState("");
  const [lessonName, setLessonName] = useState(
    savedConfig.lessonName || ""
  );

  // ================= FILE =================
  const fileInputRef = React.useRef(null);
  const wordInputRef = useRef(null);
  const [fileName, setFileName] = useState("de_trac_nghiem");

  // ================= DIALOGS =================
  const [openDialog, setOpenDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openExportDialog, setOpenExportDialog] = useState(false);
  const [openImportSourceDialog, setOpenImportSourceDialog] = useState(false);

  const [openImportModeDialog, setOpenImportModeDialog] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);

  // ================= DELETE CONTROL =================
  const [deleteIndex, setDeleteIndex] = useState(null);

  // ================= EXAM TYPE =================
  const getCollectionByExamType = (type) => {
    const collectionMap = {
      ktdk: "NGANHANG_DE",
      phieuhoc: "PHIEUHOCTAP",
      kiemtrabaicu: "KIEMTRA_BAICU",
      baitaptuan: "BAITAP_TUAN",
      ontap: "DE_ONTAP",
      luyentap: "TRACNGHIEM",
      khobau: "GAME",
      dautruong: "DAUTRUONG",
    };

    return collectionMap[type] || "BAITAP_TUAN";
  };

  // ================= OPEN DIALOG =================
  useEffect(() => {
    if (openDialog) {
      const currentType =
        examType ||
        localStorage.getItem("teacherExamType") ||
        "baitaptuan";

      setDialogExamType(currentType);
      fetchQuizList(currentType, filterYear, filterClass);
    }
  }, [openDialog]);

  // State tuần riêng cho SoanDe
  const [deTuan, setDeTuan] = useState(
    Number(localStorage.getItem("deTuan")) || 1
  );

  const hocKyMap = {
    "Giữa kỳ I": { from: 1, to: 9 },
    "Cuối kỳ I": { from: 10, to: 18 },
    "Giữa kỳ II": { from: 19, to: 27 },
    "Cuối năm": { from: 28, to: 35 },
  };

  // ⚙️ Dropdown cố định
  const semesters = ["Giữa kỳ I", "Cuối kỳ I", "Giữa kỳ II", "Cuối năm"];
  const classes = ["Lớp 1", "Lớp 2", "Lớp 3", "Lớp 4", "Lớp 5"];
  const subjects = ["Tin học", "Công nghệ"];
  const years = [
    "2025-2026",
    "2026-2027",
    "2027-2028",
    "2028-2029",
    "2029-2030",
  ];

  // ⚙️ Danh sách câu hỏi
  const [questions, setQuestions] = useState([]);

  // ⚙️ Snackbar
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // ================= LOAD CONFIG FIRESTORE =================
  
  // ================= LOAD CURRENT EXAM INFO FIRESTORE =================
  useEffect(() => {
    const loadCurrentExamInfo = async () => {
      try {
        const currentExamRef = doc(
          db,
          "CONFIG",
          "currentExamInfo"
        );

        const snap = await getDoc(currentExamRef);

        if (!snap.exists()) return;

        const data = snap.data();

        const docId = data.deTracNghiem;
        const examTypeFromFirestore = data.examType;
        const collectionName =
          data.collection ||
          getCollectionByExamType(examTypeFromFirestore);

        if (!docId || !examTypeFromFirestore) return;

        // Khôi phục loại đề
        setExamType(examTypeFromFirestore);

        localStorage.setItem(
          "teacherExamType",
          examTypeFromFirestore
        );

        // Khôi phục thông tin đề
        setSelectedDoc(docId);

        setSelectedClass(data.lop || "");
        setSelectedSubject(data.mon || "");
        setSemester(data.hocKy || "");
        setSchoolYear(data.namHoc || "");
        setExamLetter(data.examLetter || "");

        setDeTuan(Number(data.deTuan) || 1);

        // Khôi phục tên bài học
        setLessonName(data.lessonName || "");

        // Đồng bộ localStorage
        localStorage.setItem(
          "deTuan",
          String(Number(data.deTuan) || 1)
        );

        // Đồng bộ cấu hình đề
        updateQuizConfig({
          deTracNghiem: docId,
          examType: examTypeFromFirestore,
          collection: collectionName,
          deTuan: Number(data.deTuan) || 1,
        });

        // Đánh dấu đang mở đề đã lưu
        setIsEditingNewDoc(false);

      } catch (err) {
        console.error(
          "❌ Load currentExamInfo error:",
          err
        );
      }
    };

    loadCurrentExamInfo();
  }, []);


  // -----------------------
  // Load dữ liệu khi mount
  // -----------------------
  useEffect(() => {
    try {
      // Load config
      const cfg = JSON.parse(localStorage.getItem("teacherConfig") || "{}");

      if (cfg?.selectedClass) setSelectedClass(cfg.selectedClass);
      if (cfg?.selectedSubject) setSelectedSubject(cfg.selectedSubject);
      if (cfg?.lessonName) setLessonName(cfg.lessonName);

      if (cfg?.schoolYear) setSchoolYear(cfg.schoolYear);
      if (cfg?.examLetter) setExamLetter(cfg.examLetter);

      // Load quiz
      const saved = JSON.parse(localStorage.getItem("teacherQuiz") || "[]");

      if (Array.isArray(saved) && saved.length) {
        const fixed = saved.map((q) => {
          switch (q.type) {
            case "image":
              return {
                ...q,
                options: Array.from(
                  { length: 4 },
                  (_, i) => q.options?.[i] || ""
                ),
                correct: Array.isArray(q.correct) ? q.correct : [],
              };

            case "truefalse":
              return {
                ...q,
                options: q.options || ["Đúng", "Sai"],
                correct: q.correct || ["Đúng"],
              };

            case "sort":
            case "matching":
              return { ...q };

            default:
              return {
                ...q,
                type: "sort",
                options: q.options || ["", "", "", ""],
                correct: q.options ? q.options.map((_, i) => i) : [],
                pairs: [],
              };
          }
        });

        setQuestions(fixed);
      } else {
        setQuestions([createEmptyQuestion()]);
      }
    } catch (err) {
      console.error("❌ Không thể load dữ liệu:", err);
      setQuestions([createEmptyQuestion()]);
    }
  }, []);

  // 🔹 Lưu config vào localStorage khi thay đổi
  useEffect(() => {
    const cfg = {
      selectedClass,
      selectedSubject,
      semester,
      schoolYear,
      examLetter,
      lessonName,
    };

    localStorage.setItem("teacherConfig", JSON.stringify(cfg));
  }, [
    selectedClass,
    selectedSubject,
    semester,
    schoolYear,
    examLetter,
    lessonName,
  ]);

  // Đồng bộ examType vào localStorage
  useEffect(() => {
    if (examType) {
      localStorage.setItem("teacherExamType", examType);
    }
  }, [examType]);

  // -----------------------
  // Xử lý câu hỏi
  // -----------------------
  const createEmptyQuestion = () => ({
    id: `q_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    title: "",
    question: "",
    option: "",
    type: "single",
    options: ["", "", "", ""],
    score: 0.5,
    correct: [],
    sortType: "fixed",
    pairs: [],
    distractorWords: [],
    questionImage: "",
  });

  // Hàm dùng để reorder khi kéo thả (nếu dùng sau)
  function reorder(list, startIndex, endIndex) {
    const result = Array.from(list);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    return result;
  }

  const handleCreateNewQuiz = () => {
    // Xóa đề đang chọn
    setSelectedDoc(null);

    // Reset câu hỏi về 1 câu trống
    const emptyQ = createEmptyQuestion();
    setQuestions([emptyQ]);

    // Đặt trạng thái là đề mới
    setIsEditingNewDoc(true);
    setExamType("baitaptuan");
    localStorage.setItem("teacherExamType", "baitaptuan");

    setSelectedClass("");
    setSelectedSubject("");
    setSemester("");
    setSchoolYear("");
    setExamLetter("");
    setDeTuan("");
  };

  const handleAddQuestion = () =>
    setQuestions((prev) => [...prev, createEmptyQuestion()]);

  const handleDeleteQuestion = (index) => {
    setDeleteIndex(index);
    setOpenDelete(true);
  };

  const updateQuestionAt = (index, patch) => {
    setQuestions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const isQuestionValid = (q) => {
    if (!q.question?.trim()) return false;
    if (q.score <= 0) return false;

    if (q.type === "sort") {
      const nonEmptyOpts = (q.options || []).filter((o) => o?.trim());
      return nonEmptyOpts.length >= 2;
    }

    if (q.type === "matching") {
      const pairs = q.pairs || [];
      return pairs.length > 0 && pairs.every(
        (p) => p.left?.trim() && p.right?.trim()
      );
    }

    if (q.type === "single") {
      return q.options?.some((o) => o.trim()) && q.correct?.length === 1;
    }

    if (q.type === "multiple") {
      return q.options?.some((o) => o.trim()) && q.correct?.length > 0;
    }

    if (q.type === "truefalse") {
      const opts = q.options || [];
      const correct = q.correct || [];
      return opts.length > 0 && opts.some((o) => o?.trim()) &&
        correct.length === opts.length;
    }

    if (q.type === "image") {
      const hasImage = q.options?.some((o) => o);
      const hasAnswer = q.correct?.length > 0;
      return hasImage && hasAnswer;
    }

    if (q.type === "fillblank") {
      const hasOptions = q.options?.some((o) => o?.trim());
      const hasBlanks = q.option?.includes("[...]");
      return hasOptions && hasBlanks;
    }

    return false;
  };

  function extractMatchingCorrect(pairs) {
    const correct = {};
    pairs.forEach((p) => {
      correct[p.left.trim()] = p.right.trim();
    });
    return correct;
  }

  const handleSaveAll = () => {
    saveAllQuestions({
      questions,
      db,
      selectedClass,
      selectedSubject,
      semester,
      schoolYear,
      examLetter,
      examType,
      week: quizConfig?.deTuan ?? localStorage.getItem("deTuan") ?? "1",
      quizConfig,
      updateQuizConfig,
      setDeTuan,
      setSnackbar,
      setIsEditingNewDoc,
      lessonName,
    });
  };

  // --- Hàm mở dialog và fetch danh sách document ---
  const handleOpenDialog = () => {
    setSelectedDoc(null);

    const currentType =
      examType ||
      localStorage.getItem("teacherExamType") ||
      "baitaptuan";

    setDialogExamType(currentType);
    localStorage.setItem("teacherExamType", currentType);

    fetchQuizList(currentType, filterYear, filterClass);
  };

  // 🔹 Hàm lấy danh sách đề trong Firestore
  const fetchQuizList = async (
    type,
    year = filterYear,
    cls = filterClass
  ) => {
    setLoadingList(true);

    try {
      let docs = [];

      // ===== GIỮ NGUYÊN CÁC LOẠI ĐỀ HIỆN TẠI =====
      if (type !== "luyentap") {
        const colName = getCollectionByExamType(type);

        const snap = await getDocs(collection(db, colName));

        docs = snap.docs.map((d) => ({
          id: d.id,
          name: d.id,
          collection: colName,
          ...d.data(),
        }));
      }

      // ===== LUYỆN TẬP TIN HỌC =====
      else {
        const collections = [
          "TRACNGHIEM3_New",
          "TRACNGHIEM4_New",
          "TRACNGHIEM5_New",
        ];

        docs = [];

        for (const colName of collections) {
          try {
            const snap = await getDocs(collection(db, colName));

            const classNumber = colName.match(/TRACNGHIEM(\d+)_New/)?.[1];

            const colDocs = snap.docs.map((d) => ({
              id: d.id,
              name: d.id,
              collection: colName,
              lop: `Lớp ${classNumber}`,
              year,
              ...d.data(),
            }));

            docs.push(...colDocs);
          } catch (err) {
            console.error(`Lỗi đọc collection ${colName}:`, err);
          }
        }
      }

      setDocList(docs);

      if (docs.length > 0) {
        setSelectedDoc(docs[0].id);
      }
    } catch (err) {
      console.error("❌ Lỗi khi lấy danh sách đề:", err);

      setSnackbar({
        open: true,
        message: "❌ Không thể tải danh sách đề!",
        severity: "error",
      });
    } finally {
      setLoadingList(false);
      setOpenDialog(true);
    }
  };

  // 🔹 Hàm mở đề được chọn
  const handleOpenSelectedDoc = createHandleOpenSelectedDoc({
    selectedDoc,
    setSnackbar,
    setOpenDialog,
    getCollectionByExamType,
    dialogExamType,
    docList,
    db,
    setDialogExamType,
    setExamType,
    setLessonName,
    setDeTuan,
    normalizeFirestoreQuiz,
    setQuestions,
    setSelectedClass,
    setSelectedSubject,
    setSemester,
    setSchoolYear,
    setExamLetter,
    updateQuizConfig,
    setIsEditingNewDoc,
  });

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      createEmptyQuestion(),
    ]);
  };

  const handleDeleteSelectedDoc = () => {
    if (!selectedDoc) {
      setSnackbar({
        open: true,
        message: "Vui lòng chọn một đề trước khi xóa.",
        severity: "warning",
      });
      return;
    }

    setOpenDialog(true);
    setOpenDeleteDialog(true);
  };

  const confirmDeleteSelectedDoc = async () => {
    setOpenDeleteDialog(false);

    try {
      const docToDelete = docList.find((d) => d.id === selectedDoc);
      if (!docToDelete) return;

      await deleteDoc(doc(db, docToDelete.collection, docToDelete.id));

      const updatedList = docList.filter((d) => d.id !== docToDelete.id);
      setDocList(updatedList);
      updateQuizConfig({ quizList: updatedList });
      setSelectedDoc(null);

      const isCurrentQuizDeleted =
        selectedClass === docToDelete?.class &&
        selectedSubject === docToDelete?.subject &&
        semester === docToDelete?.semester &&
        schoolYear === docToDelete?.schoolYear &&
        examLetter === docToDelete?.examLetter;

      if (isCurrentQuizDeleted) {
        setQuestions([createEmptyQuestion()]);
        updateQuizConfig({ deTracNghiem: null });
      }

      setSnackbar({
        open: true,
        message: "🗑️ Đã xóa đề thành công!",
        severity: "success",
      });
    } catch (err) {
      console.error("❌ Lỗi khi xóa đề:", err);
      setSnackbar({
        open: true,
        message: `❌ Lỗi khi xóa đề: ${err.message}`,
        severity: "error",
      });
    }
  };

  useEffect(() => {
    try {
      const cfg = JSON.parse(
        localStorage.getItem("teacherConfig") || "{}"
      );

      if (cfg?.selectedClass) setSelectedClass(cfg.selectedClass);
      if (cfg?.selectedSubject) setSelectedSubject(cfg.selectedSubject);
      if (cfg?.lessonName) setLessonName(cfg.lessonName);
      if (cfg?.schoolYear) setSchoolYear(cfg.schoolYear);
      if (cfg?.examLetter) setExamLetter(cfg.examLetter);

      const saved = JSON.parse(
        localStorage.getItem("teacherQuiz") || "[]"
      );

      if (Array.isArray(saved) && saved.length > 0) {
        const fixed = saved.map((q) => {
          const typeMap = {
            single: "single",
            multiple: "multiple",
            truefalse: "truefalse",
            true_false: "truefalse",
            sort: "sort",
            ordering: "sort",
            matching: "matching",
            image: "image",
            fillblank: "fillblank",
            fill_blank: "fillblank",
          };

          const questionType = typeMap[q.type] || "single";

          switch (questionType) {
            case "single":
              return {
                ...q,
                type: "single",
                options: q.options || ["", "", "", ""],
                correct: Array.isArray(q.correct) ? q.correct : [],
              };

            case "multiple":
              return {
                ...q,
                type: "multiple",
                options: q.options || ["", "", "", ""],
                correct: Array.isArray(q.correct) ? q.correct : [],
              };

            case "truefalse":
              return {
                ...q,
                type: "truefalse",
                options: q.options || ["Đúng", "Sai"],
                correct: q.correct || ["Đúng"],
              };

            case "sort":
              return {
                ...q,
                type: "sort",
                options: q.options || ["", "", "", ""],
                correct: Array.isArray(q.correct) ? q.correct : [],
              };

            case "matching":
              return {
                ...q,
                type: "matching",
                pairs: Array.isArray(q.pairs) ? q.pairs : [],
              };

            case "image":
              return {
                ...q,
                type: "image",
                options: Array.from(
                  { length: 4 },
                  (_, i) => q.options?.[i] || ""
                ),
                correct: Array.isArray(q.correct) ? q.correct : [],
              };

            case "fillblank":
              return {
                ...q,
                type: "fillblank",
                options: Array.isArray(q.options) ? q.options : [],
                distractorWords: Array.isArray(q.distractorWords)
                  ? q.distractorWords
                  : [],
                correct: Array.isArray(q.correct) ? q.correct : [],
              };

            default:
              return {
                ...q,
                type: questionType,
                options: q.options || ["", "", "", ""],
                correct: Array.isArray(q.correct) ? q.correct : [],
              };
          }
        });

        setQuestions(fixed);
      } else {
        setQuestions([createEmptyQuestion()]);
      }
    } catch (err) {
      console.error("❌ Không thể load dữ liệu:", err);
      setQuestions([createEmptyQuestion()]);
    }
  }, []);

  const handleImageChange = async (qi, oi, file) => {
    try {
      const imageUrl = await uploadImageToCloudinary(file);

      const newOptions = [...questions[qi].options];
      newOptions[oi] = imageUrl;

      updateQuestionAt(qi, { options: newOptions });
    } catch (err) {
      console.error("❌ Lỗi upload hình:", err);
      setSnackbar({
        open: true,
        message: `❌ Upload hình thất bại: ${err.message}`,
        severity: "error",
      });
    }
  };

  const handleExportJSON = () => {
    handleExportQuiz({
      questions,
      selectedClass,
      semester,
      schoolYear,
      examLetter,
      selectedSubject,
      selectedDoc,
      fileName,
      setFileName,
      setOpenExportDialog,
      setSnackbar,
    });
  };

  const handleConfirmExport = () => {
    setOpenExportDialog(false);

    handleConfirmExportQuiz({
      fileName,
      questions,
      setSnackbar,
    });
  };

  const handleImportJSON = (e) => {
    handleImportQuiz({
      event: e,
      setQuestions: (data) => {
        setImportData(data);
        setOpenImportModeDialog(true);
      },
      setSnackbar,
    });
  };

  const handleImportOverwrite = () => {
    setQuestions(importData);

    setSelectedDoc(null);
    setIsEditingNewDoc(true);

    setOpenImportModeDialog(false);

    setSnackbar({
      open: true,
      message: "✅ Nhập đề thành công!",
      severity: "success",
    });
  };

  const handleImportAppend = () => {
    setQuestions((prev) => {
      const isEmpty =
        prev.length === 1 && !prev[0].question;

      const base = isEmpty ? [] : prev;

      const newData = importData.map((q) => ({
        ...q,
        id: `q_${Date.now()}_${Math.random()}`,
      }));

      return [...base, ...newData];
    });

    setOpenImportModeDialog(false);

    setSnackbar({
      open: true,
      message: "✅ Nhập đề thành công!",
      severity: "success",
    });
  };

  const escapeHTML = (str = "") => {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  };

  const handleImportWord = async (e) => {
    await handleImportWordQuiz({
      event: e,
      questions,
      setQuestions,
      setImportData,
      setOpenImportModeDialog,
      setLessonInput,
      setSnackbar,
    });
  };

  const isLT = examType === "luyentap";
  const isKTDK = examType === "ktdk";
  const isPhieuHoc = examType === "phieuhoc";
  const isKiemTraBaiCu = examType === "kiemtrabaicu";

  const getSx = (ltWidth) => {
    if (isLT) return { flex: 1, minWidth: ltWidth };
    if (isKTDK) return { flex: 1, minWidth: 130 };

    if (isPhieuHoc || isKiemTraBaiCu) {
      return { flex: 1, minWidth: ltWidth / 2 };
    }

    return { flex: 1, minWidth: 160 };
  };

  const handleExportWord = (fileName) => {
    if (!fileName || !fileName.trim()) {
      fileName = "questions";
    }

    exportQuestionsToWord(questions, fileName.trim());
    setOpenExport(false);
  };

  const getDefaultName = () => {
    const cls = selectedClass || "";
    const les = (lesson || lessonInput || "").trim();

    return `${cls} - ${les}`;
  };

  const buildExportFileName = () => {
    const lop = selectedClass?.replace("Lớp ", "") || "";
    const mon = selectedSubject || "";
    const nam = schoolYear || "";
    const ky = semester || "";
    const de = examLetter || "";

    if (examType === "ktdk") {
      const kyShort =
        ky === "Cuối năm"
          ? "CN"
          : ky === "Giữa kỳ I"
          ? "GK1"
          : ky === "Cuối kỳ I"
          ? "CK1"
          : ky === "Giữa kỳ II"
          ? "GK2"
          : ky;

      return `KTĐK_${mon} ${lop}_${kyShort}_${nam} (${de})`;
    }

    if (examType === "baitaptuan") {
      return `BaiTap_${mon} ${lop}_Tuan ${deTuan || ""}`;
    }

    if (examType === "luyentap") {
      return `LTTH_${mon} ${lop}_${lessonInput || lessonName || "Bai"}`;
    }

    return `DE_${mon}_${lop}`;
  };

  const confirmDelete = () => {
    setQuestions((prev) =>
      prev.filter((_, i) => i !== deleteIndex)
    );

    setOpenDelete(false);
    setDeleteIndex(null);
  };

  const moveQuestionUp = (index) => {
    if (index === 0) return;

    setQuestions((prev) => {
      const newArr = [...prev];
      [newArr[index - 1], newArr[index]] = [
        newArr[index],
        newArr[index - 1],
      ];
      return newArr;
    });
  };

  const moveQuestionDown = (index) => {
    setQuestions((prev) => {
      if (index === prev.length - 1) return prev;

      const newArr = [...prev];
      [newArr[index + 1], newArr[index]] = [
        newArr[index],
        newArr[index + 1],
      ];
      return newArr;
    });
  };

  const moveQuestionTop = (index) => {
    setQuestions((prev) => {
      const arr = [...prev];
      const item = arr.splice(index, 1)[0];
      arr.unshift(item);
      return arr;
    });
  };

  const moveQuestionBottom = (index) => {
    setQuestions((prev) => {
      const arr = [...prev];
      const item = arr.splice(index, 1)[0];
      arr.push(item);
      return arr;
    });
  };

  const APPBAR_HEIGHT = 10;

return (
  <Box
    sx={{
      height: "94vh",
      bgcolor: "#f4f6f8",
      display: "flex",
      justifyContent: "center",
      overflow: "hidden", // 👈 khóa scroll toàn trang
    }}
  >
    {/* ================= WRAPPER ================= */}
    <Box
      sx={{
        width: "100%",
        maxWidth: 1000,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
      }}
    >

      {/* ================= CARD 1 (HEADER + FORM - FIXED) ================= */}
      <Card
        elevation={3}
        sx={{
          flexShrink: 0,
          mt: 1,
          mb: 1,
          borderRadius: 2,
          bgcolor: "rgba(255,255,255,0.92)",
          backdropFilter: "blur(14px)",
          overflow: "visible",
          border: "1px solid rgba(0,0,0,0.05)",
        }}
      >

        {/* ================= HEADER ================= */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 2,
            py: 1,
            borderBottom: "1px solid rgba(0,0,0,0.06)",
            background: "linear-gradient(to right, #ffffff, #f9fbff)",
            flexWrap: "wrap",
            gap: 1,
          }}
        >

          {/* LEFT TOOLBAR */}
          <Stack direction="row" spacing={0.5} alignItems="center">

            <Tooltip title="Soạn đề mới">
              <IconButton
                onClick={handleCreateNewQuiz}
                sx={{
                  color: "#1976d2",
                  "&:hover": { bgcolor: "rgba(25,118,210,0.08)" },
                }}
              >
                <AddIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title="Mở đề">
              <IconButton
                onClick={handleOpenDialog}
                sx={{
                  color: "#1976d2",
                  "&:hover": { bgcolor: "rgba(25,118,210,0.08)" },
                }}
              >
                <FolderOpenIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title="Lưu đề">
              <IconButton
                onClick={handleSaveAll}
                sx={{
                  color: "#1976d2",
                  "&:hover": { bgcolor: "rgba(25,118,210,0.08)" },
                }}
              >
                <SaveIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title="Xuất đề kiểm tra">
              <IconButton
                onClick={() => setOpenExport(true)}
                sx={{
                  color: "#2e7d32",
                  "&:hover": { bgcolor: "rgba(46,125,50,0.08)" },
                }}
              >
                <DownloadIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title="Nhập đề kiểm tra">
              <IconButton
                onClick={() => setOpenImportSourceDialog(true)}
                sx={{
                  color: "#ed6c02",
                  "&:hover": { bgcolor: "rgba(237,108,2,0.08)" },
                }}
              >
                <UploadFileIcon />
              </IconButton>
            </Tooltip>
          </Stack>

          {/* RIGHT TITLE */}
          <Box
            sx={{
              ml: 2,
              px: 1.5,
              py: 0.5,
              borderRadius: 1,
              bgcolor: "rgba(25,118,210,0.08)",

              flex: "1 1 auto",   // 👈 cho phép co giãn
              minWidth: 0,        // 👈 bắt buộc để wrap hoạt động đúng
              display: "flex",
              justifyContent: "center",
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: "1rem", sm: "1.3rem" }, // 👈 nhỏ hơn trên mobile
                fontWeight: 700,
                color: "#1976d2",
                letterSpacing: 0.5,
                textAlign: "center",

                wordBreak: "break-word", // 👈 cho phép xuống dòng
                lineHeight: 1.5,
              }}
            >
              TẠO ĐỀ KIỂM TRA
            </Typography>
          </Box>

        </Box>

        {/* ================= FORM ================= */}
        <ExamFilterToolbar
          isPhieuHoc={isPhieuHoc}
          isKiemTraBaiCu={isKiemTraBaiCu}
          getSx={getSx}
          examType={examType}
          setExamType={setExamType}
          selectedClass={selectedClass}
          setSelectedClass={setSelectedClass}
          classes={classes}
          lessonName={lessonName}
          setLessonName={setLessonName}
          selectedSubject={selectedSubject}
          setSelectedSubject={setSelectedSubject}
          subjects={subjects}
          deTuan={deTuan}
          setDeTuan={setDeTuan}
          schoolYear={schoolYear}
          setSchoolYear={setSchoolYear}
          years={years}
          semester={semester}
          setSemester={setSemester}
          examLetter={examLetter}
          setExamLetter={setExamLetter}
        />
      </Card>

      {/* ================= CARD 2 (SCROLL AREA ONLY) ================= */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto", // 👈 CHỈ CUỘN Ở ĐÂY
          minHeight: 0,
        }}
      >
        <Card elevation={4} sx={{ p: 3, borderRadius: 2 }}>
          <Stack spacing={3}>
            {questions.map((q, qi) => (
              <QuestionCard
                key={q.id || qi}
                q={q}
                qi={qi}
                updateQuestionAt={updateQuestionAt}
                handleDeleteQuestion={handleDeleteQuestion}
                handleImageChange={handleImageChange}
                handleSaveAll={() =>
                  saveAllQuestions({
                    questions,
                    db,
                    selectedClass,
                    selectedSubject,
                    semester,
                    schoolYear,
                    examLetter,
                    examType,
                    week: deTuan,
                    quizConfig,
                    updateQuizConfig,
                    setDeTuan,
                    setSnackbar,
                    setIsEditingNewDoc,
                    lessonName,
                  })
                }
                moveQuestionUp={moveQuestionUp}       // 👈 thêm
                moveQuestionDown={moveQuestionDown}   // 👈 thêm
                moveQuestionTop={moveQuestionTop}
                moveQuestionBottom={moveQuestionBottom}
                totalQuestions={questions.length}
              />
            ))}
          </Stack>

          <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
            <Button variant="contained" onClick={addQuestion}>
              Thêm câu hỏi
            </Button>
          </Stack>
        </Card>
      </Box>

      {/* ================= ALL DIALOGS (GIỮ NGUYÊN 100%) ================= */}
      <OpenExamDialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        dialogExamType={dialogExamType}
        setDialogExamType={setDialogExamType}
        filterClass={filterClass}
        setFilterClass={setFilterClass}
        filterYear={filterYear}
        setFilterYear={setFilterYear}
        classes={classes}
        loadingList={loadingList}
        docList={docList}
        selectedDoc={selectedDoc}
        setSelectedDoc={setSelectedDoc}
        handleOpenSelectedDoc={handleOpenSelectedDoc}
        handleDeleteSelectedDoc={handleDeleteSelectedDoc}
        fetchQuizList={fetchQuizList}
      />

      <ExportDialog
        open={openExportDialog}
        onClose={() => setOpenExportDialog(false)}
        fileName={fileName}
        setFileName={setFileName}
        onConfirm={handleConfirmExport}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
      </Snackbar>

      <ExamDeleteConfirmDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        onConfirm={confirmDeleteSelectedDoc}
      />

      <ImportModeDialog
        open={openImportModeDialog}
        onClose={() => setOpenImportModeDialog(false)}
        onOverwrite={handleImportOverwrite}
        onAppend={handleImportAppend}
      />

      <ImportSourceDialog
        open={openImportSourceDialog}
        onClose={() => setOpenImportSourceDialog(false)}
        onSelectJSON={() => {
          setOpenImportSourceDialog(false);
          fileInputRef.current?.click();
        }}
        onSelectWord={() => {
          setOpenImportSourceDialog(false);
          wordInputRef.current?.click();
        }}
      />

      <ExportSourceDialog
        open={openExport}
        onClose={() => setOpenExport(false)}
        onSelectJSON={() => {
          setOpenExport(false);
          handleConfirmExportQuiz({
            fileName: buildExportFileName() || "de_trac_nghiem",
            questions,
            setSnackbar,
          });
        }}
        onSelectWord={() => {
          const fileName = buildExportFileName();
          setOpenExport(false);
          handleExportWord(fileName);
        }}
      />
      
      <DeleteQuestionDialog
        open={openDelete}
        onClose={() => setOpenDelete(false)}
        onConfirm={confirmDelete}
        index={deleteIndex}
      />

      {/* INPUT IMPORT JSON */}
      <input
        type="file"
        accept=".json,application/json"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleImportJSON}
      />

      {/* INPUT IMPORT WORD */}
      <input
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ref={wordInputRef}
        style={{ display: "none" }}
        onChange={handleImportWord}
      />

    </Box>
  </Box>
);
}
