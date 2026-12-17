
import { doc, getDoc, collection, getDocs } from "firebase/firestore";

export const getQuizDocId = async ({
  db,
  configData,
  namHoc,
  classLabel,
  hocKiFromConfig,
  monHocFromConfig,
  studentInfo,
  setNotFoundMessage,
  examType,
}) => {
  const hocKiMap = {
    "Cuối kỳ I": "CKI",
    "Giữa kỳ I": "GKI",
    "Cuối kỳ II": "CKII",
    "Giữa kỳ II": "GKII",
    "Cả năm": "CN",
    "Cuối năm": "CN",
  };

  const hocKiCode = hocKiMap[hocKiFromConfig];

  const yearKey = namHoc
    ? namHoc.split("-").map((x) => x.slice(-2)).join("-")
    : "";

  const className =
    studentInfo?.className || classLabel || "";

  const subject = (
    studentInfo?.mon ||
    monHocFromConfig ||
    ""
  ).trim();

  const week = Number(studentInfo?.selectedWeek);

  // Thông báo lỗi thống nhất
  const showNotFound = (examName, currentSubject = subject, currentWeek = week) => {
    const subjectText = currentSubject || "Chưa xác định môn học";
    const weekText = currentWeek ? `Tuần ${currentWeek}` : "";

    setNotFoundMessage(
      `❌ Không tìm thấy đề ${examName} - ${subjectText}${weekText ? ` - ${weekText}` : ""}`
    );
  };

  // ID theo đúng hàm saveAllQuestions
  const weeklyDocId = `quiz_${className}_${subject}_${week}`;

  // ================= KIỂM TRA BÀI CŨ =================
  if (
    configData?.kiemTraBaiCu === true ||
    examType === "kiemtrabaicu"
  ) {
    if (!className || !subject || !week) {
      setNotFoundMessage(
        "❌ Không xác định được lớp, môn học hoặc tuần!"
      );
      return null;
    }

    const docId = weeklyDocId;
    const collectionName = "KIEMTRA_BAICU";

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      showNotFound("Kiểm tra bài cũ");
      return null;
    }

    return { docId, collectionName };
  }

  // ================= ÔN TẬP =================
  if (configData?.onTap || examType === "ontap") {
    const classNumber = className.match(/\d+/)?.[0];

    if (!classNumber || !subject || !hocKiCode || !yearKey) {
      setNotFoundMessage(
        "❌ Không xác định được lớp, môn học, học kỳ hoặc năm học!"
      );
      return null;
    }

    const docId =
      `quiz_Lớp ${classNumber}_${subject}_${hocKiCode}_${yearKey}`;

    const collectionName = "DE_ONTAP";

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      showNotFound(
        `Ôn tập - ${hocKiFromConfig || "Chưa xác định học kỳ"}`,
        subject,
        ""
      );
      return null;
    }

    return { docId, collectionName };
  }

  // ================= KIỂM TRA ĐỊNH KỲ =================
  if (configData?.kiemTraDinhKi || examType === "ktdk") {
    const classNumber = className.match(/\d+/)?.[0];

    if (!classNumber || !subject || !hocKiCode || !yearKey) {
      setNotFoundMessage(
        "❌ Không xác định được thông tin đề kiểm tra định kỳ!"
      );
      return null;
    }

    const snap = await getDocs(
      collection(db, "NGANHANG_DE")
    );

    const found = snap.docs.find((d) => {
      const id = d.id;

      return (
        id.includes(`Lớp ${classNumber}`) &&
        id.includes(subject) &&
        id.includes(hocKiCode) &&
        id.includes(yearKey)
      );
    });

    if (!found) {
      showNotFound(
        `Kiểm tra định kỳ - ${hocKiFromConfig || ""}`,
        subject,
        ""
      );
      return null;
    }

    return {
      docId: found.id,
      collectionName: "NGANHANG_DE",
    };
  }

  // ================= LUYỆN TẬP =================
  if (examType === "luyentap") {
    const classNumber = className.match(/\d+/)?.[0];

    const docId =
      studentInfo?.deTracNghiem ||
      studentInfo?.id ||
      configData?.deTracNghiem;

    if (!classNumber || !docId) {
      showNotFound("Luyện tập");
      return null;
    }

    let configYear = "";

    try {
      const configSnap = await getDoc(
        doc(db, "CONFIG", "config")
      );

      if (configSnap.exists()) {
        configYear = configSnap.data()?.namHoc || "";
      }
    } catch (err) {
      console.error("Lỗi đọc năm học:", err);
    }

    const normalizeYear = (y = "") =>
      y.replace(/–/g, "-").replace(/\s/g, "").trim();

    const isOldYear =
      normalizeYear(configYear) === "2026-2027";

    const collectionName = isOldYear
      ? `TRACNGHIEM${classNumber}`
      : `TRACNGHIEM${classNumber}_New`;

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      showNotFound("Luyện tập");
      return null;
    }

    return { docId, collectionName };
  }

  // ================= PHIẾU HỌC TẬP =================
  {/*if (examType === "phieuhoc") {
    if (!className || !subject || !week) {
      setNotFoundMessage(
        "❌ Không xác định được lớp, môn học hoặc tuần!"
      );
      return null;
    }

    const docId = weeklyDocId;
    const collectionName = "PHIEUHOCTAP";

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      const lessonName =
        studentInfo?.lessonName ||
        studentInfo?.tenBai ||
        "Phiếu học tập";

      showNotFound(`${lessonName}`);
      return null;
    }

    return { docId, collectionName };
  }

  // ================= ĐI TÌM KHO BÁU =================
  if (examType === "treasure-map") {
    if (!className || !subject || !week) {
      setNotFoundMessage(
        "❌ Không xác định được lớp, môn học hoặc tuần!"
      );
      return null;
    }

    const docId = weeklyDocId;
    const collectionName = "GAME";

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      showNotFound("Đi tìm kho báu");
      return null;
    }

    return { docId, collectionName };
  }

  // ================= ĐẤU TRƯỜNG =================
  if (examType === "knowledge-arena") {
    if (!className || !subject || !week) {
      setNotFoundMessage(
        "❌ Không xác định được lớp, môn học hoặc tuần!"
      );
      return null;
    }

    const docId = weeklyDocId;
    const collectionName = "DAUTRUONG";

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      showNotFound("Đấu trường");
      return null;
    }

    return { docId, collectionName };
  }*/}

  // ================= BÀI TẬP TUẦN =================
  if (configData?.baiTapTuan || examType === "baitaptuan") {
    if (!className || !subject || !week) {
      setNotFoundMessage(
        "❌ Không xác định được lớp, môn học hoặc tuần!"
      );
      return null;
    }

    const docId = weeklyDocId;
    const collectionName = "BAITAP_TUAN";

    const examSnap = await getDoc(
      doc(db, collectionName, docId)
    );

    if (!examSnap.exists()) {
      const lessonName =
        studentInfo?.lessonName ||
        studentInfo?.tenBai ||
        "Bài tập tuần";

      showNotFound(lessonName);
      return null;
    }

    return { docId, collectionName };
  }

  setNotFoundMessage("❌ Không xác định loại đề");
  return null;
};
