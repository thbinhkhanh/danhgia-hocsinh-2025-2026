
import { doc, getDoc, setDoc } from "firebase/firestore";

export const createHandleOpenSelectedDoc = ({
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
}) => {
  const handleOpenSelectedDoc = async () => {
    if (!selectedDoc) {
      setSnackbar({
        open: true,
        message: "Vui lòng chọn một đề trước khi mở.",
        severity: "warning",
      });
      return;
    }

    setOpenDialog(false);

    try {
      // ===== XÁC ĐỊNH COLLECTION =====
      let collectionName = getCollectionByExamType(dialogExamType);

      if (dialogExamType === "luyentap") {
        const currentDoc = docList.find((d) => d.id === selectedDoc);

        if (!currentDoc?.collection) {
          throw new Error(
            "Không xác định được collection của đề luyện tập"
          );
        }

        collectionName = currentDoc.collection;
      }

      // ===== ĐỌC ĐỀ FIRESTORE =====
      const docRef = doc(db, collectionName, selectedDoc);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        setSnackbar({
          open: true,
          message: "❌ Không tìm thấy đề này!",
          severity: "error",
        });
        return;
      }

      const data = docSnap.data();

      // ===== LƯU THÔNG TIN ĐỀ HIỆN TẠI =====
      const currentExamInfo = {
        deTracNghiem: selectedDoc,

        examType: dialogExamType,
        collection: collectionName,

        lop: data.class || data.lop || "",
        mon: data.subject || data.mon || data.monHoc || "",

        hocKy: data.semester || data.hocKy || "",
        namHoc: data.schoolYear || data.namHoc || "",

        examLetter: data.examLetter || "",
        deTuan: Number(
          data.week ||
          data.tuan ||
          Number(selectedDoc.match(/_(\\d+)$/)?.[1]) ||
          1
        ),

        lessonName:
          data.lessonName ||
          data.title ||
          data.tenBai ||
          data.lesson ||
          "",

        updatedAt: new Date(),
      };

      await setDoc(
        doc(db, "CONFIG", "currentExamInfo"),
        currentExamInfo
      );

      // ===== XÁC ĐỊNH LOẠI ĐỀ =====
      let examTypeFromCollection = "bt";

      if (collectionName === "DAUTRUONG") {
        examTypeFromCollection = "knowledge-arena";
      } else if (collectionName === "GAME") {
        examTypeFromCollection = "treasure-map";
      } else if (collectionName === "NGANHANG_DE") {
        examTypeFromCollection = "ktdk";
      } else if (collectionName.startsWith("TRACNGHIEM")) {
        examTypeFromCollection = "luyentap";
      } else if (collectionName === "DE_ONTAP") {
        examTypeFromCollection = "ontap";
      } else if (collectionName === "PHIEUHOCTAP") {
        examTypeFromCollection = "phieuhoc";
      } else if (collectionName === "KIEMTRA_BAICU") {
        examTypeFromCollection = "kiemtrabaicu";
      } else if (collectionName === "BAITAP_TUAN") {
        examTypeFromCollection = "baitaptuan";
      }

      setDialogExamType(examTypeFromCollection);
      setExamType(examTypeFromCollection);

      localStorage.setItem(
        "teacherExamType",
        examTypeFromCollection
      );

      // ===== KHÔI PHỤC THÔNG TIN RIÊNG CỦA ĐỀ =====
      const examInfo = {
        docId: selectedDoc,
        examType: examTypeFromCollection,
        collection: collectionName,

        selectedClass:
          data.class ||
          data.lop ||
          "",

        selectedSubject:
          data.subject ||
          data.mon ||
          data.monHoc ||
          "",

        semester:
          data.semester ||
          data.hocKy ||
          "",

        schoolYear:
          data.schoolYear ||
          data.namHoc ||
          "",

        examLetter:
          data.examLetter ||
          data.maDe ||
          selectedDoc.match(/\(([A-Z])\)$/)?.[1] ||
          "",

        lessonName:
          ["phieuhoc", "kiemtrabaicu"].includes(
            examTypeFromCollection
          )
            ? (
                data.lessonName ||
                data.title ||
                data.tenBai ||
                data.lesson ||
                ""
              )
            : examTypeFromCollection === "luyentap"
              ? selectedDoc
              : "",
      };

      // ===== CẬP NHẬT GIAO DIỆN =====
      setSelectedClass(examInfo.selectedClass);
      setSelectedSubject(examInfo.selectedSubject);
      setSemester(examInfo.semester);
      setSchoolYear(examInfo.schoolYear);
      setExamLetter(examInfo.examLetter);
      setLessonName(examInfo.lessonName);

      // ===== TUẦN =====
      const weekFromFile =
        data.week ||
        data.tuan ||
        (
          [
            "phieuhoc",
            "kiemtrabaicu",
            "treasure-map",
            "knowledge-arena",
          ].includes(examTypeFromCollection)
            ? Number(selectedDoc.match(/_(\d+)$/)?.[1]) || 1
            : 1
        );

      setDeTuan(Number(weekFromFile));
      localStorage.setItem("deTuan", String(weekFromFile));

      // ===== CHUẨN HÓA CÂU HỎI =====
      let rawQuestions = data.questions || [];

      if (
        examTypeFromCollection === "bt" ||
        examTypeFromCollection === "ktdk" ||
        examTypeFromCollection === "luyentap"
      ) {
        rawQuestions = normalizeFirestoreQuiz(rawQuestions);
      }

      const fixedQuestions = rawQuestions;

      setQuestions(fixedQuestions);

      // ===== LƯU RIÊNG THÔNG TIN TỪNG ĐỀ =====
      let oldConfig = {};

      try {
        oldConfig = JSON.parse(
          localStorage.getItem("teacherConfig") || "{}"
        );
      } catch (error) {
        console.error("Lỗi đọc teacherConfig:", error);
      }

      const exams = {
        ...(oldConfig.exams || {}),
        [selectedDoc]: examInfo,
      };

      const newConfig = {
        ...oldConfig,
        exams,
        currentDocId: selectedDoc,
      };

      localStorage.setItem(
        "teacherConfig",
        JSON.stringify(newConfig)
      );

      // ===== LƯU ĐỀ ĐANG MỞ =====
      localStorage.setItem("deTracNghiemId", selectedDoc);
      localStorage.setItem(
        "deTracNghiemCollection",
        collectionName
      );

      localStorage.setItem(
        "teacherQuiz",
        JSON.stringify(fixedQuestions)
      );

      // ===== CONTEXT =====
      updateQuizConfig({
        deTracNghiem: selectedDoc,
        examType: examTypeFromCollection,
        collection: collectionName,
      });

      // ===== CONFIG FIRESTORE =====
      try {
        const configRef = doc(db, "CONFIG", "config");

        await setDoc(
          configRef,
          {
            deTracNghiem: selectedDoc,
            examType: examTypeFromCollection,
            deTuan: Number(weekFromFile),
          },
          { merge: true }
        );

        setIsEditingNewDoc(false);
      } catch (err) {
        console.error("❌ Lỗi ghi CONFIG:", err);
      }

    } catch (err) {
      console.error(err);

      setSnackbar({
        open: true,
        message: `❌ Lỗi khi mở đề: ${err.message}`,
        severity: "error",
      });
    }
  };

  return handleOpenSelectedDoc;
};
