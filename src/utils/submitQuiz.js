
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
// import { exportQuizPDF } from "./utils/exportQuizPDF";

export const handleSubmitQuiz = async ({
  studentName,
  studentClass,
  studentId,
  studentInfo,
  studentResult,
  setStudentResult,
  setSnackbar,
  setSaving,
  setSubmitted,
  setOpenAlertDialog,
  setUnansweredQuestions,
  setOpenResultDialog,
  questions,
  answers,
  startTime,
  db,
  config,
  configData,
  selectedWeek,
  getQuestionMax,
  capitalizeName,
  mapHocKyToDocKey,
  formatTime,
  exportQuizPDF,
}) => {
  try {
    if (studentName === "Test") {
      setSnackbar({
        open: true,
        message: "Đây là trang test",
        severity: "info",
      });
      return;
    }

    // ================= CHUẨN HÓA EXAM TYPE =================

   const examType =
    configData?.examType ||
    config?.examType ||
    "";

    const kiemTraDinhKi = examType === "ktdk";

    const hocKiConfig = configData?.hocKy || "UNKNOWN";
    const hocKiKey = mapHocKyToDocKey(hocKiConfig);

    const namHocKey = (
      config?.namHoc ||
      configData?.namHoc ||
      "2026-2027"
    ).replace(/-/g, "_");

    if (!studentClass || !studentName) {
      setSnackbar({
        open: true,
        message: "Thiếu thông tin học sinh",
        severity: "info",
      });
      return;
    }

    // ================= KIỂM TRA CÂU CHƯA LÀM =================

    const unanswered = questions.filter(q => {
      const a = answers[q.id];

      if (q.type === "single") {
        return a === undefined || a === null || a === "";
      }

      if (q.type === "multiple") {
        return !Array.isArray(a) || a.length === 0;
      }

      if (q.type === "image") {
        const isSingle =
          Array.isArray(q.correct) && q.correct.length === 1;

        if (isSingle) {
          return a === undefined || a === null || a.length === 0;
        }

        return !Array.isArray(a) || a.length === 0;
      }

      if (q.type === "truefalse") {
        return !Array.isArray(a) || a.length !== q.options.length;
      }

      if (q.type === "fillblank") {
        return !Array.isArray(a) || a.some(v => !v);
      }

      // Sort và matching không coi là unanswered
      return false;
    });

    if (unanswered.length > 0) {
      setUnansweredQuestions(
        unanswered.map(
          q => questions.findIndex(item => item.id === q.id) + 1
        )
      );

      setOpenAlertDialog(true);
      return;
    }

    // ================= TÍNH ĐIỂM =================

    setSaving(true);

    let total = 0;

    questions.forEach(q => {
      const rawAnswer = answers[q.id];

      if (q.type === "single") {
        const ua = Number(rawAnswer);

        if (
          Array.isArray(q.correct)
            ? q.correct.includes(ua)
            : q.correct === ua
        ) {
          total += q.score ?? 1;
        }

      } else if (q.type === "multiple" || q.type === "image") {
        const userSet = new Set(
          Array.isArray(rawAnswer) ? rawAnswer : []
        );

        const correctSet = new Set(
          Array.isArray(q.correct) ? q.correct : [q.correct]
        );

        if (
          userSet.size === correctSet.size &&
          [...correctSet].every(x => userSet.has(x))
        ) {
          total += q.score ?? 1;
        }

      } else if (q.type === "sort") {
        const defaultOrder = q.options.map((_, idx) => idx);

        const userOrder =
          Array.isArray(rawAnswer) && rawAnswer.length > 0
            ? rawAnswer
            : defaultOrder;

        const userTexts = userOrder.map(idx => q.options[idx]);

        const correctTexts = Array.isArray(q.correctTexts)
          ? q.correctTexts
          : [];

        const isCorrect =
          userTexts.length === correctTexts.length &&
          userTexts.every((t, i) => t === correctTexts[i]);

        if (isCorrect) {
          total += q.score ?? 1;
        }

      } else if (q.type === "matching") {
        const correctArray = Array.isArray(q.correct)
          ? q.correct
          : [];

        const userArray = Array.isArray(rawAnswer)
          ? rawAnswer
          : [];

        const isCorrect =
          userArray.length > 0 &&
          userArray.length === correctArray.length &&
          userArray.every((val, i) => val === correctArray[i]);

        if (isCorrect) {
          total += q.score ?? 1;
        }

      } else if (q.type === "truefalse") {
        const userArray = Array.isArray(rawAnswer)
          ? rawAnswer
          : [];

        const correctArray = Array.isArray(q.correct)
          ? q.correct
          : [];

        if (userArray.length === correctArray.length) {
          const isAllCorrect = userArray.every((val, i) => {
            const originalIdx = Array.isArray(q.initialOrder)
              ? q.initialOrder[i]
              : i;

            return val === correctArray[originalIdx];
          });

          if (isAllCorrect) {
            total += q.score ?? 1;
          }
        }

      } else if (q.type === "fillblank") {
        const userAnswers = Array.isArray(rawAnswer)
          ? rawAnswer
          : [];

        const correctAnswers = Array.isArray(q.options)
          ? q.options
          : [];

        if (userAnswers.length === correctAnswers.length) {
          const isAllCorrect = correctAnswers.every((correct, i) => {
            if (
              !userAnswers[i] ||
              !correct ||
              typeof correct.text !== "string"
            ) {
              return false;
            }

            return (
              String(userAnswers[i]).trim().toLowerCase() ===
              correct.text.trim().toLowerCase()
            );
          });

          if (isAllCorrect) {
            total += q.score ?? 1;
          }
        }
      }
    });

    setSubmitted(true);

    // ================= TÍNH THỜI GIAN =================

    const durationSec = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : 0;

    const durationStr = formatTime(durationSec);

    // ================= PDF CHO KIỂM TRA ĐỊNH KỲ =================

    const hocKi = window.currentHocKi || "GKI";
    const monHoc = window.currentMonHoc || "Không rõ";

    if (kiemTraDinhKi && typeof exportQuizPDF === "function") {
      const quizTitle =
        `KTĐK ${hocKi.toUpperCase()} - ${monHoc.toUpperCase()}`;

      exportQuizPDF(
        studentInfo,
        studentInfo.className,
        questions,
        answers,
        total,
        durationStr,
        quizTitle
      );
    }

    const ngayKiemTra = new Date().toLocaleDateString("vi-VN");

    // ================= TÍNH PHẦN TRĂM =================

    const totalQuestions = questions.length;

    const correctCount = questions.reduce((count, q) => {
      const rawAnswer = answers[q.id];

      let isCorrect = false;

      if (q.type === "single") {
        const ua = Number(rawAnswer);

        isCorrect = Array.isArray(q.correct)
          ? q.correct.includes(ua)
          : q.correct === ua;

      } else if (q.type === "multiple" || q.type === "image") {
        const userSet = new Set(
          Array.isArray(rawAnswer) ? rawAnswer : []
        );

        const correctSet = new Set(
          Array.isArray(q.correct) ? q.correct : [q.correct]
        );

        isCorrect =
          userSet.size === correctSet.size &&
          [...correctSet].every(x => userSet.has(x));

      } else if (q.type === "sort") {
        const userOrder =
          Array.isArray(rawAnswer) && rawAnswer.length > 0
            ? rawAnswer
            : q.options.map((_, i) => i);

        const userTexts = userOrder.map(i => q.options[i]);

        const correctTexts = Array.isArray(q.correctTexts)
          ? q.correctTexts
          : [];

        isCorrect =
          userTexts.length === correctTexts.length &&
          userTexts.every((t, i) => t === correctTexts[i]);

      } else if (q.type === "matching") {
        const userArray = Array.isArray(rawAnswer)
          ? rawAnswer
          : [];

        const correctArray = Array.isArray(q.correct)
          ? q.correct
          : [];

        isCorrect =
          userArray.length === correctArray.length &&
          userArray.every((v, i) => v === correctArray[i]);

      } else if (q.type === "truefalse") {
        const userArray = Array.isArray(rawAnswer)
          ? rawAnswer
          : [];

        const correctArray = Array.isArray(q.correct)
          ? q.correct
          : [];

        isCorrect =
          userArray.length === correctArray.length &&
          userArray.every((val, i) => {
            const idx = Array.isArray(q.initialOrder)
              ? q.initialOrder[i]
              : i;

            return val === correctArray[idx];
          });

      } else if (q.type === "fillblank") {
        const userAnswers = Array.isArray(rawAnswer)
          ? rawAnswer
          : [];

        const correctAnswers = Array.isArray(q.options)
          ? q.options
          : [];

        isCorrect =
          userAnswers.length === correctAnswers.length &&
          correctAnswers.every((c, i) =>
            String(userAnswers[i] || "").trim().toLowerCase() ===
            String(c.text || "").trim().toLowerCase()
          );
      }

      return count + (isCorrect ? 1 : 0);
    }, 0);

    const maxScore = questions.reduce(
      (sum, q) => sum + (q.score ?? 1),
      0
    );

    const phanTram =
      maxScore > 0
        ? Math.round((total / maxScore) * 100)
        : 0;

    // ================= HIỂN THỊ KẾT QUẢ =================

    setStudentResult({
      hoVaTen: capitalizeName(studentName),
      lop: studentClass,
      diem: total,
      diemTN: phanTram,
    });

    setOpenResultDialog(true);

    // ================= FIRESTORE =================

    const classKey = studentClass.replace(/\./g, "_");

    const subjectKey =
      config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

    const hsRef = doc(
      db,
      `DATA_${namHocKey}`,
      classKey,
      "HOCSINH",
      studentId
    );

    // ================= KIỂM TRA ĐỊNH KỲ =================

    if (examType === "ktdk") {
      const termDoc = mapHocKyToDocKey(
        configData?.hocKy || "Giữa kỳ I"
      );

      await updateDoc(hsRef, {
        [`${subjectKey}.ktdk.${termDoc}.lyThuyet`]: total,
        [`${subjectKey}.ktdk.${termDoc}.lyThuyetPhanTram`]: phanTram,
        [`${subjectKey}.ktdk.${termDoc}.ngayKiemTra`]: ngayKiemTra,
        [`${subjectKey}.ktdk.${termDoc}.thoiGianLamBai`]: durationStr,
      }).catch(async err => {
        if (err.code === "not-found") {
          await setDoc(
            hsRef,
            {
              [subjectKey]: {
                ktdk: {
                  [termDoc]: {
                    lyThuyet: total,
                    lyThuyetPhanTram: phanTram,
                    ngayKiemTra,
                    thoiGianLamBai: durationStr,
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

    // ================= ÔN TẬP =================

    } else if (examType === "ontap") {
      const termDoc = mapHocKyToDocKey(
        configData?.hocKy || "CKI"
      );

      const today = new Date().toLocaleDateString("vi-VN");

      const snap = await getDoc(hsRef);

      const data = snap.exists() ? snap.data() : {};

      const current =
        data?.[subjectKey]?.[termDoc] || {};

      const oldScore = current.lyThuyet ?? 0;

      const isHigh = total > oldScore;

      const base = {
        lyThuyet: isHigh ? total : oldScore,

        phanTram: isHigh
          ? phanTram
          : current.phanTram ?? phanTram,

        ngayLam: today,

        thoiGianLamBai: isHigh
          ? durationStr
          : current.thoiGianLamBai ?? durationStr,

        soLanLam: (current.soLanLam ?? 0) + 1,
      };

      await updateDoc(hsRef, {
        [`${subjectKey}.${termDoc}`]: base,
      }).catch(async err => {
        if (err.code === "not-found") {
          await setDoc(
            hsRef,
            {
              [subjectKey]: {
                [termDoc]: base,
              },
            },
            { merge: true }
          );
        } else {
          throw err;
        }
      });

    // ================= KIỂM TRA BÀI CŨ =================

    } else if (examType === "kiemtrabaicu") {
      const weekNumber = Number(selectedWeek);

      if (!weekNumber) {
        throw new Error(
          "Không xác định được tuần học của kiểm tra bài cũ!"
        );
      }

      const weekData = {
        TN_diem: phanTram,

        TN_status:
          phanTram >= 75
            ? "Hoàn thành tốt"
            : phanTram >= 50
            ? "Hoàn thành"
            : "Chưa hoàn thành",

        thoiGianLamBai: durationStr,
        ngayLam: ngayKiemTra,
      };

      await setDoc(
        hsRef,
        {
          [subjectKey]: {
            ktbc: {
              [`tuan_${weekNumber}`]: weekData,
            },
          },
        },
        { merge: true }
      );

    // ================= BÀI TẬP TUẦN =================

    } else if (examType === "baitaptuan") {
      const weekNumber = Number(selectedWeek);

      if (!weekNumber) {
        throw new Error(
          "Không xác định được tuần học của bài tập!"
        );
      }

      const resultText =
        phanTram >= 75
          ? "Hoàn thành tốt"
          : phanTram >= 50
          ? "Hoàn thành"
          : "Chưa hoàn thành";

      const weekData = {
        TN_diem: phanTram,
        TN_status: resultText,
        ngayLam: new Date().toLocaleDateString("vi-VN"),
        thoiGianLamBai: durationStr,
      };

      await setDoc(
        hsRef,
        {
          [subjectKey]: {
            dgtx: {
              [`tuan_${weekNumber}`]: weekData,
            },
          },
        },
        { merge: true }
      );

    } else {
      throw new Error(
        `examType không được hỗ trợ: ${examType}`
      );
    }

  } catch (err) {
    console.error("❌ Lỗi khi lưu điểm:", err);

    setSnackbar?.({
      open: true,
      message: "Có lỗi xảy ra khi lưu kết quả bài làm!",
      severity: "error",
    });

  } finally {
    setSaving(false);
  }
};
