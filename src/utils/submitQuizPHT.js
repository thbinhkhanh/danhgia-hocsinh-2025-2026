
import { doc, setDoc } from "firebase/firestore";

export const handleSubmitQuizPHT = async ({
  studentName,
  studentClass,
  studentId,
  studentInfo,
  setStudentResult,
  setSnackbar,
  setSaving,
  setSubmitted,
  questions,
  answers,
  startTime,
  durationStr,
  db,
  config,
  configData,
  selectedWeek,
  formatTime,
  capitalizeName,
  totalScore,
  maxTotalScore,
}) => {
  try {
    // ================= KIỂM TRA HỌC SINH =================

    if (!studentName || !studentClass || !studentId) {
      setSnackbar?.({
        open: true,
        message: "Thiếu thông tin học sinh!",
        severity: "warning",
      });
      return;
    }

    // ================= CHUẨN HÓA EXAM TYPE =================

    const rawExamType =
      configData?.examType ||
      config?.examType ||
      "";

    const examType = String(rawExamType).trim().toLowerCase();

    // Chỉ cho phép lưu kết quả Phiếu học tập
    if (examType !== "phieuhoc") {
      throw new Error(
        `examType không hợp lệ cho Phiếu học tập: ${
          rawExamType || "chưa xác định"
        }`
      );
    }

    // ================= KIỂM TRA CÂU HỎI =================

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("Không có dữ liệu câu hỏi!");
    }

    // ================= KIỂM TRA ĐIỂM =================

    if (
      typeof totalScore !== "number" ||
      typeof maxTotalScore !== "number" ||
      maxTotalScore <= 0
    ) {
      throw new Error("Không xác định được điểm bài làm!");
    }

    setSaving?.(true);

    // ================= TÍNH ĐIỂM =================

    // Điểm thang 10, làm tròn theo nấc 0.5
    const diem10 =
      Math.ceil(
        ((totalScore / maxTotalScore) * 10) * 2 - 0.5
      ) / 2;

    // Điểm phần trăm thang 100
    const phanTram = Math.round(
      (totalScore / maxTotalScore) * 100
    );

    // ================= THỜI GIAN =================

    let thoiGianLamBai = durationStr || "";

    if (!thoiGianLamBai && startTime && formatTime) {
      const durationSec = Math.floor(
        (Date.now() - startTime) / 1000
      );

      thoiGianLamBai = formatTime(durationSec);
    }

    if (!thoiGianLamBai) {
      thoiGianLamBai = "00:00";
    }

    // ================= NGÀY LÀM BÀI =================

    const ngayLam = new Date().toLocaleDateString("vi-VN");

    // ================= NĂM HỌC =================

    const namHoc =
      config?.namHoc || configData?.namHoc;

    if (!namHoc) {
      throw new Error("Không xác định được năm học!");
    }

    const namHocKey = namHoc.replace(/-/g, "_");

    // ================= TUẦN HỌC =================

    const weekNumber = Number(selectedWeek);

    if (!Number.isInteger(weekNumber) || weekNumber <= 0) {
      throw new Error("Không xác định được tuần học!");
    }

    // ================= CHUẨN HÓA LỚP =================

    const classKey = studentClass.replace(/\./g, "_");

    // ================= XÁC ĐỊNH MÔN HỌC =================

    const mon = config?.mon || configData?.mon;

    const monKey =
      mon === "Công nghệ"
        ? "CongNghe"
        : mon === "Tin học"
        ? "TinHoc"
        : null;

    if (!monKey) {
      throw new Error("Không xác định được môn học!");
    }

    // ================= FIRESTORE REFERENCE =================

    const hsRef = doc(
      db,
      `DATA_${namHocKey}`,
      classKey,
      "HOCSINH",
      studentId
    );

    // ================= DỮ LIỆU PHIẾU HỌC TẬP =================

    const weekData = {
      diem: phanTram,
      thoiGianLamBai,
      ngayLam,
    };

    // ================= HIỂN THỊ KẾT QUẢ =================

    setStudentResult?.({
      hoVaTen: capitalizeName
        ? capitalizeName(studentName)
        : studentName,
      lop: studentClass,
      diem: diem10,
      diemTN: phanTram,
    });

    // ================= LƯU FIRESTORE =================

    await setDoc(
      hsRef,
      {
        [monKey]: {
          [examType]: {
            [`tuan_${weekNumber}`]: weekData,
          },
        },
      },
      { merge: true }
    );

    // ================= HOÀN TẤT =================

    setSubmitted?.(true);

    setSnackbar?.({
      open: true,
      message: "Đã lưu kết quả phiếu học tập thành công!",
      severity: "success",
    });

  } catch (err) {
    console.error("❌ Lỗi khi lưu phiếu học tập:", err);

    setSnackbar?.({
      open: true,
      message: err.message || "Không lưu được phiếu học tập!",
      severity: "error",
    });

  } finally {
    setSaving?.(false);
  }
};
