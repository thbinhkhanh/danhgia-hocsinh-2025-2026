
import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

import {
  Dialog,
  DialogContent,
  Typography,
  Box,
  IconButton,
  Stack,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

const ResultDialog = ({
  open,
  onClose,
  dialogMode,
  dialogMessage,
  studentResult,
  choXemDiem,
  configData,
  convertPercentToScore,
}) => {
  const confettiIntervalRef = useRef(null);
  const hasCelebratedRef = useRef(false);

  const studentName = (
    studentResult?.hoVaTen || "Học sinh"
  ).normalize("NFC");

  // ================= LẤY ĐIỂM GỐC =================
  // Dùng để xét pháo giấy, không phụ thuộc choXemDiem

  const getRawScore = () => {
    const examType = configData?.examType;

    // Kiểm tra định kỳ
    if (examType === "ktdk") {
      return studentResult?.diem ?? "";
    }

    // Kiểm tra bài cũ
    if (examType === "kiemtrabaicu") {
      return convertPercentToScore(studentResult?.diemTN);
    }

    // Bài tập tuần
    if (examType === "baitaptuan") {
      return convertPercentToScore(studentResult?.diemTN);
    }

    // Ôn tập
    if (examType === "ontap") {
      return studentResult?.diem ?? "";
    }

    return "";
  };

  // ================= ĐIỂM HIỂN THỊ =================

  const getScore = () => {
    if (!choXemDiem) return null;
    return getRawScore();
  };

  // ================= PHÁO GIẤY =================

  useEffect(() => {
    // Đóng hộp thoại thì reset để lần mở tiếp theo có thể bắn pháo
    if (!open) {
      hasCelebratedRef.current = false;

      if (confettiIntervalRef.current) {
        clearInterval(confettiIntervalRef.current);
        confettiIntervalRef.current = null;
      }

      return;
    }

    // Không bắn pháo khi không tìm thấy học sinh
    if (dialogMode === "notFound") return;

    // Lấy điểm độc lập với quyền xem điểm
    const score = Number(getRawScore());

    // KTDK: đạt từ 4 điểm
    // Các loại khác: đạt từ 8,5 điểm
    const examType = configData?.examType;
    const minScore = examType === "ktdk" ? 4 : 8.5;

    if (!Number.isFinite(score) || score < minScore) return;

    // Tránh bắn pháo nhiều lần khi component render lại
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

    // Bắn pháo đợt đầu
    confetti({
      particleCount: 150,
      spread: 110,
      origin: { y: 0.6 },
      zIndex: 99999,
    });

    // Bắn pháo hai bên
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
    dialogMode,
    studentResult,
    configData,
    convertPercentToScore,
  ]);

  // ================= DỌN DẸP =================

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
      onClose={(event, reason) => {
        if (
          reason === "backdropClick" ||
          reason === "escapeKeyDown"
        ) {
          return;
        }

        onClose();
      }}
      disableEscapeKeyDown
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
        {dialogMode === "notFound" ? (
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 700,
              color: "#ef4444",
              fontFamily:
                '"Segoe UI","Arial","Helvetica","Noto Sans","sans-serif"',
            }}
          >
            {dialogMessage}
          </Typography>
        ) : (
          <Stack spacing={2.5} alignItems="center">
            {/* ICON */}
            <Box
              sx={{
                width: 85,
                height: 85,
                borderRadius: "50%",
                background: "#4caf50",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 36,
              }}
            >
              {choXemDiem ? "🏆" : "✓"}
            </Box>

            {/* NAME */}
            <Typography
              sx={{
                fontSize: 22,
                fontWeight: 700,
                color: "#0f172a",
                textTransform: "none",
                fontFamily:
                  '"Segoe UI","Arial","Helvetica","Noto Sans","sans-serif"',
                fontFeatureSettings: '"kern" 1, "liga" 1',
                textRendering: "optimizeLegibility",
              }}
            >
              {(studentResult?.hoVaTen || "Học sinh")
                .trim()
                .normalize("NFC")
                .toLocaleUpperCase("vi-VN")}
            </Typography>

            {/* CLASS */}
            <Typography
              sx={{
                fontSize: 15,
                color: "#1565c0",
                fontWeight: 600,
              }}
            >
              Lớp: {studentResult?.lop}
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
              <Typography sx={{ fontSize: 13, color: "#64748b" }}>
                Điểm của bạn
              </Typography>

              <Typography
                sx={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: "#1976d2",
                  minHeight: 40,
                  lineHeight: 1,
                }}
              >
                {choXemDiem ? getScore() : "\u200B"}
              </Typography>
            </Box>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ResultDialog;
