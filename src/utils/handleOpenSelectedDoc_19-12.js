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
          throw new Error("Không xác định được collection của đề luyện tập");
        }

        collectionName = currentDoc.collection;

        localStorage.setItem("deTracNghiemCollection", currentDoc.collection);
        localStorage.setItem("deTracNghiemId", selectedDoc);
      }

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
      }

      setDialogExamType(examTypeFromCollection);
      setExamType(examTypeFromCollection);
      localStorage.setItem("teacherExamType", examTypeFromCollection);

      // ===== TÊN BÀI =====
      if (examTypeFromCollection === "luyentap") {
        setLessonName(selectedDoc);
      } else if (
        examTypeFromCollection === "phieuhoc" ||
        examTypeFromCollection === "kiemtrabaicu"
      ) {
        setLessonName(
          data.lessonName ||
          data.title ||
          data.tenBai ||
          data.lesson ||
          ""
        );
      } else {
        setLessonName("");
      }

      // ===== TUẦN =====
      const weekFromFile =
        data.week ||
        data.tuan ||
        (
          ["phieuhoc", "kiemtrabaicu", "treasure-map", "knowledge-arena"].includes(
            examTypeFromCollection
          )
            ? Number(selectedDoc.match(/_(\d+)$/)?.[1]) || 1
            : 1
        );

      setDeTuan(Number(weekFromFile));
      localStorage.setItem("deTuan", weekFromFile);

      try {
        const configRef = doc(db, "CONFIG", "config");
        await setDoc(
          configRef,
          { deTuan: Number(weekFromFile) },
          { merge: true }
        );
      } catch (err) {
        console.error("❌ Lỗi ghi deTuan CONFIG:", err);
      }

      // ===== CHUẨN HÓA CÂU HỎI =====
      let rawQuestions = data.questions || [];

      // Chỉ chuẩn hóa các loại đề cũ vốn đã sử dụng hàm này
      if (
        examTypeFromCollection === "bt" ||
        examTypeFromCollection === "ktdk" ||
        examTypeFromCollection === "luyentap"
      ) {
        rawQuestions = normalizeFirestoreQuiz(rawQuestions);
      }

      // GAME và ĐẤU TRƯỜNG sử dụng nguyên cấu trúc câu hỏi đã lưu
      const fixedQuestions = rawQuestions;

      // ===== CẬP NHẬT STATE =====
      setQuestions(fixedQuestions);
      setSelectedClass(data.class || data.lop || "");
      setSelectedSubject(
        data.subject || data.mon || data.monHoc || ""
      );
      setSemester(data.semester || "");
      setSchoolYear(data.schoolYear || "");
      setExamLetter(data.examLetter || "");

      // ===== CONTEXT + STORAGE =====
      updateQuizConfig({
        deTracNghiem: selectedDoc,
        examType: examTypeFromCollection,
        collection: collectionName,
      });

      localStorage.setItem("deTracNghiemId", selectedDoc);
      localStorage.setItem("teacherQuiz", JSON.stringify(fixedQuestions));

      localStorage.setItem(
        "teacherConfig",
        JSON.stringify({
          selectedClass: data.class || "",
          selectedSubject: data.subject || "",
          semester: data.semester || "",
          schoolYear: data.schoolYear || "",
          examLetter: data.examLetter || "",
          lessonName:
            ["phieuhoc", "kiemtrabaicu"].includes(examTypeFromCollection)
              ? data.lessonName || data.title || data.tenBai || data.lesson || ""
              : "",
        })
      );

      // ===== CONFIG CHUNG =====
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