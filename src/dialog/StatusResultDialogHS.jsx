
import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

import {
  Dialog,
  DialogContent,
  Button,
  Typography,
  Box,
  IconButton,
  Stack,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

const StatusResultDialogGV = ({
  open,
  onClose,
  doneStudent,
  config,
  choXemDiem,
  convertPercentToScore,
}) => {
  // =====================================================
  // REF PHÁO GIẤY
  // =====================================================

  const confettiIntervalRef = useRef(null);
  const hasCelebratedRef = useRef(false);
  const previousStudentIdRef = useRef(null);

  // =====================================================
  // THÔNG TIN HỌC SINH
  // =====================================================

  const studentName = (
    doneStudent?.hoVaTen || "Học sinh"
  ).normalize("NFC");

  const studentId =
    doneStudent?.maDinhDanh ||
    doneStudent?.hoVaTen ||
    null;

  // =====================================================
  // NHẬN DIỆN DẠNG BÀI
  // =====================================================

  const examType = String(
    config?.examType || config?.loaiKiemTra || ""
  )
    .trim()
    .toLowerCase();

  // =====================================================
  // TÍNH ĐIỂM GỐC
  // KHÔNG PHỤ THUỘC CHO XEM ĐIỂM
  // =====================================================

  const getRawScore = () => {
    if (examType === "baitaptuan") {
      return convertPercentToScore(doneStudent?.diemTN);
    }

    if (examType === "ktdk") {
      return doneStudent?.diemTN ?? "";
    }

    return doneStudent?.diemTN ?? "";
  };

  // Điểm dùng để xét điều kiện pháo giấy
  const rawScore = getRawScore();

  const numericScore =
    rawScore !== null &&
    rawScore !== undefined &&
    rawScore !== "" &&
    Number.isFinite(Number(rawScore))
      ? Number(rawScore)
      : null;

  // Điểm hiển thị vẫn tuân theo choXemDiem
  const displayScore = choXemDiem ? rawScore : "";

  // =====================================================
  // PHÁO GIẤY - MỖI HỌC SINH ĐƯỢC KIỂM TRA RIÊNG
  // =====================================================

  useEffect(() => {
    // Dialog đóng hoặc không có học sinh
    if (!open || !studentId) {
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
    if (numericScore === null) return;

    // KTDK: từ 4 điểm
    // Các dạng bài khác: từ 8,5 điểm
    const minScore = examType === "ktdk" ? 4 : 8.5;

    if (numericScore < minScore) return;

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
    open,
    studentId,
    numericScore,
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

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: "18px",
          overflow: "hidden",
          background: "#f8fafc",
          boxShadow: "0 20px 60px rgba(0,0,0,0.18)",

          // FONT CHUẨN VIỆT NAM
          fontFamily:
            '"Segoe UI","Arial","Helvetica","sans-serif"',

          textRendering: "optimizeLegibility",
          WebkitFontSmoothing: "antialiased",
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
        <Stack direction="row" alignItems="center" spacing={1}>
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
          onClick={onClose}
          sx={{
            position: "absolute",
            right: 10,
            top: 10,
            color: "#fff",
            bgcolor: "rgba(255,255,255,0.15)",
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* CONTENT */}
      <DialogContent
        sx={{
          px: 3,
          py: 4,
          textAlign: "center",
        }}
      >
        <Stack spacing={2.5} alignItems="center">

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
            {choXemDiem ? "🏆" : "✓"}
          </Box>

          <Typography
            sx={{
              fontSize: 22,
              fontWeight: 700,
              color: "#0f172a",

              textTransform: "none",
              letterSpacing: 0,

              fontFamily:
                '"Segoe UI","Arial","Helvetica","sans-serif"',

              fontFeatureSettings: '"kern" 1',
            }}
          >
            {studentName}
          </Typography>

          {/* STATUS */}
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 600,
              color: choXemDiem ? "#16a34a" : "#dc2626",
            }}
          >
            Đã hoàn thành bài kiểm tra
          </Typography>

          {/* SCORE */}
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
            <Typography sx={{ fontSize: 13, color: "#64748b", mb: 1 }}>
              Điểm của bạn
            </Typography>

            <Box
              sx={{
                height: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Typography
                sx={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: "#1976d2",
                  lineHeight: 1,
                  textAlign: "center",
                }}
              >
                {choXemDiem ? displayScore : "\u200B"}
              </Typography>
            </Box>
          </Box>
        </Stack>
      </DialogContent>

      {/* ACTION */}
      <Box sx={{ px: 3, pb: 3, display: "flex", justifyContent: "center" }}>
        <Box
          onClick={onClose}
          sx={{
            px: 3,
            py: 1,
            borderRadius: "12px",
            background: "#1976d2",
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            transition: "0.2s",
            userSelect: "none",
            "&:hover": {
              opacity: 0.9,
              transform: "translateY(-1px)",
            },
            "&:active": {
              transform: "scale(0.98)",
            },
          }}
        >
          OK
        </Box>
      </Box>
    </Dialog>
  );
};

export default StatusResultDialogGV;
