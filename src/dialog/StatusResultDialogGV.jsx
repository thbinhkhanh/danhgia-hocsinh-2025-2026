
import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Stack,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

const StatusResultDialogGV = ({
  studentForTracNghiem,
  setStudentForTracNghiem,
  studentScores,
  config,
  convertPercentToScore,
  deleteStudentScore,
  onDeleteRequest,
}) => {
  // =====================================================
  // REF PHÁO GIẤY
  // =====================================================

  const confettiIntervalRef = useRef(null);
  const hasCelebratedRef = useRef(false);
  const previousStudentIdRef = useRef(null);

  // =====================================================
  // NHẬN DIỆN DẠNG BÀI - CHỈ SỬ DỤNG EXAMTYPE
  // =====================================================

  const examType = config?.examType || "";

  const isPHT = examType === "phieuhoc";

  const isKiemTraBaiCu = examType === "kiemtrabaicu";

  const isBaiTapTuan = examType === "baitaptuan";

  const isDanhGiaTuan = examType === "danhgiatuan";

  const isKTĐK = examType === "ktdk";

  const isOnTap = examType === "ontap";

  const isKhoBau = examType === "khobau";

  const isDauTruong = examType === "dautruong";

  // =====================================================
  // LẤY THÔNG TIN HỌC SINH
  // =====================================================

  const score =
    studentScores?.[studentForTracNghiem?.maDinhDanh] || {};

  const studentName = (
    studentForTracNghiem?.hoVaTen || "Học sinh"
  )
    .trim()
    .normalize("NFC");

  // =====================================================
  // LẤY ĐIỂM THEO TỪNG DẠNG
  // =====================================================

  const getScore = () => {
    // 1. PHIẾU HỌC TẬP
    if (isPHT) {
      return score.diem ?? score.TN_diem ?? null;
    }

    // 2. KIỂM TRA BÀI CŨ
    if (isKiemTraBaiCu) {
      return score.TN_diem ?? null;
    }

    // 3. BÀI TẬP TUẦN
    if (isBaiTapTuan) {
      return score.TN_diem ?? null;
    }

    // 4. KIỂM TRA ĐỊNH KỲ
    if (isKTĐK) {
      return score.lyThuyet ?? score.TN_diem ?? null;
    }

    // 5. ÔN TẬP
    if (isOnTap) {
      return (
        score.lyThuyet ??
        score.diem ??
        score.TN_diem ??
        null
      );
    }

    // 6. ĐI TÌM KHO BÁU
    if (isKhoBau) {
      return (
        score.TN_diem ??
        score.diem ??
        null
      );
    }

    // 7. ĐẤU TRƯỜNG TRI THỨC
    if (isDauTruong) {
      return (
        score.DT_diem ??
        score.diem ??
        score.TN_diem ??
        null
      );
    }

    return null;
  };

  const rawScore = getScore();

  // Điểm đã được quy đổi ở onSnapshot.
  // Không quy đổi thêm lần nữa.
  const finalScore =
    rawScore !== null &&
    rawScore !== undefined &&
    rawScore !== "" &&
    Number.isFinite(Number(rawScore))
      ? Number(rawScore)
      : null;

  // =====================================================
  // PHÁO GIẤY - MỖI HỌC SINH ĐƯỢC KIỂM TRA RIÊNG
  // =====================================================

  useEffect(() => {
    const studentId = studentForTracNghiem?.maDinhDanh;

    // Không có học sinh: reset trạng thái
    if (!studentId) {
      previousStudentIdRef.current = null;
      hasCelebratedRef.current = false;

      if (confettiIntervalRef.current) {
        clearInterval(confettiIntervalRef.current);
        confettiIntervalRef.current = null;
      }

      return;
    }

    // Khi chuyển sang học sinh khác
    if (previousStudentIdRef.current !== studentId) {
      previousStudentIdRef.current = studentId;
      hasCelebratedRef.current = false;

      if (confettiIntervalRef.current) {
        clearInterval(confettiIntervalRef.current);
        confettiIntervalRef.current = null;
      }
    }

    // Chưa có điểm hợp lệ thì không bắn
    if (finalScore === null) return;

    // KTDK: từ 4 điểm
    // Các dạng bài khác: từ 8,5 điểm
    const minScore = examType === "ktdk" ? 4 : 8.5;

    if (finalScore < minScore) return;

    // Mỗi học sinh chỉ bắn một lần trong lần mở hiện tại
    if (hasCelebratedRef.current) return;

    hasCelebratedRef.current = true;

    const duration = 3000;
    const animationEnd = Date.now() + duration;

    const defaults = {
      startVelocity: 35,
      spread: 360,
      ticks: 60,
      zIndex: 99999,
    };

    const randomInRange = (min, max) =>
      Math.random() * (max - min) + min;

    // Pháo đợt đầu
    confetti({
      particleCount: 150,
      spread: 110,
      origin: { y: 0.6 },
      zIndex: 99999,
    });

    // Pháo hai bên
    confettiIntervalRef.current = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        clearInterval(confettiIntervalRef.current);
        confettiIntervalRef.current = null;
        return;
      }

      const particleCount = 50 * (timeLeft / duration);

      confetti({
        ...defaults,
        particleCount,
        origin: {
          x: randomInRange(0.1, 0.3),
          y: Math.random() - 0.2,
        },
      });

      confetti({
        ...defaults,
        particleCount,
        origin: {
          x: randomInRange(0.7, 0.9),
          y: Math.random() - 0.2,
        },
      });
    }, 250);

    return () => {
      if (confettiIntervalRef.current) {
        clearInterval(confettiIntervalRef.current);
        confettiIntervalRef.current = null;
      }
    };
  }, [
    studentForTracNghiem?.maDinhDanh,
    finalScore,
    examType,
  ]);

  // =====================================================
  // DỌN DẸP KHI COMPONENT BỊ GỠ
  // =====================================================

  useEffect(() => {
    return () => {
      if (confettiIntervalRef.current) {
        clearInterval(confettiIntervalRef.current);
        confettiIntervalRef.current = null;
      }
    };
  }, []);

  // =====================================================
  // KHÔNG CÓ HỌC SINH THÌ KHÔNG HIỂN THỊ DIALOG
  // ĐẶT SAU TẤT CẢ HOOK ĐỂ TRÁNH LỖI REACT
  // =====================================================

  if (!studentForTracNghiem) return null;

  // =====================================================
  // NÚT XÓA KẾT QUẢ
  // =====================================================

  const showDeleteButton =
    (isPHT && finalScore !== null) ||
    (isKiemTraBaiCu && finalScore !== null) ||
    (isBaiTapTuan && finalScore !== null) ||
    (isKTĐK && finalScore !== null) ||
    (isOnTap && finalScore !== null) ||
    (isKhoBau && finalScore !== null) ||
    (isDauTruong && finalScore !== null);

  return (
    <Dialog
      open={!!studentForTracNghiem}
      onClose={() => setStudentForTracNghiem(null)}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: "18px",
          overflow: "hidden",
          background: "#f8fafc",
          boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
          fontFamily:
            '"Segoe UI","Arial","Helvetica","Noto Sans","sans-serif"',
          textRendering: "optimizeLegibility",
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
          fontFeatureSettings: '"kern" 1, "liga" 1',
        },
      }}
    >
      {/* HEADER */}
      <Box
        sx={{
          px: 3,
          py: 1.5,
          color: "#fff",
          background: "linear-gradient(135deg, #1976d2, #42a5f5)",
          position: "relative",
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              bgcolor: "rgba(255,255,255,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
            }}
          >
            🎯
          </Box>

          <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
            KẾT QUẢ
          </Typography>
        </Stack>

        <IconButton
          onClick={() => setStudentForTracNghiem(null)}
          sx={{
            position: "absolute",
            right: 10,
            top: 10,
            color: "#fff",
            bgcolor: "rgba(255,255,255,0.15)",
            "&:hover": {
              bgcolor: "rgba(255,255,255,0.25)",
            },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* CONTENT */}
      <DialogContent sx={{ px: 3, py: 4 }}>
        <Stack spacing={2.5} alignItems="center" textAlign="center">

          {/* ICON */}
          <Box
            sx={{
              width: 90,
              height: 90,
              borderRadius: "50%",
              background: "#4caf50",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontSize: 38,
            }}
          >
            🏆
          </Box>

          {/* NAME */}
          <Typography
            sx={{
              fontSize: 22,
              fontWeight: 700,
              color: "#0f172a",
              fontFamily:
                '"Segoe UI","Arial","Helvetica","Noto Sans","sans-serif"',
            }}
          >
            {studentName}
          </Typography>

          {/* STATUS */}
          {finalScore != null ? (
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: 600,
                color: "#16a34a",
              }}
            >
              Đã hoàn thành bài kiểm tra
            </Typography>
          ) : (
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: 600,
                color: "#f59e0b",
              }}
            >
              Chưa có dữ liệu bài kiểm tra
            </Typography>
          )}

          {/* SCORE */}
          {finalScore !== null && finalScore !== undefined && (
            <Box
              sx={{
                mt: 1,
                px: 3,
                py: 2,
                borderRadius: "14px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                minWidth: 160,
              }}
            >
              <Typography sx={{ fontSize: 13, color: "#64748b" }}>
                Điểm bài làm
              </Typography>

              <Typography
                sx={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: "#1976d2",
                }}
              >
                {finalScore}
              </Typography>
            </Box>
          )}
        </Stack>
      </DialogContent>

      {/* ACTION - GIỮ NGUYÊN NÚT XÓA */}
      {showDeleteButton && (
        <Box sx={{ pb: 3, display: "flex", justifyContent: "center" }}>
          <Box
            onClick={() => {
              onDeleteRequest(
                studentForTracNghiem.maDinhDanh,
                studentForTracNghiem.hoVaTen
              );

              setStudentForTracNghiem(null);
            }}
            sx={{
              px: 3,
              py: 1,
              borderRadius: "12px",
              background: "#ef4444",
              color: "#fff",
              fontSize: 13,
              cursor: "pointer",
              "&:hover": { opacity: 0.9 },
            }}
          >
            XÓA KẾT QUẢ
          </Box>
        </Box>
      )}
    </Dialog>
  );
};

export default StatusResultDialogGV;
