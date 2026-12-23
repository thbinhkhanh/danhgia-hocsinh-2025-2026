
import React from "react";

import {
  Box,
  Grid,
  Paper,
  Typography,
  Chip,
} from "@mui/material";

/* =====================================================
   DANH SÁCH HỌC SINH - HIỂN THỊ 5 CỘT
===================================================== */

export default function GiaoVien_Kahoot_ShowFull({
  students = [],
  config,
  studentScores = {},
  studentStatus = {},
  getMode,
  saveRecentStudent,
  setStudentForTracNghiem,
  setStudentForDanhGia,
  convertPercentToScore,
}) {
  // Lấy cả examType và mode để tránh bỏ sót dạng bài mới.
  const getCurrentMode = () => {
    const examType = String(
      //config?.loaiKiemTra || config?.examType || ""
      config?.examType || config?.loaiKiemTra || ""
    ).trim();

    const mode = String(getMode?.(config) || "").trim();

    const knownModes = [
      "ktdk",
      "phieuhoc",
      "kiemtrabaicu",
      "baitaptuan",
      "ontap",
      "danhgiatuan",
      "khobau",
      "dautruong",
    ];

    if (knownModes.includes(examType)) return examType;
    if (knownModes.includes(mode)) return mode;

    return "";
  };

  // Các dạng bài hiển thị kết quả bằng điểm.
  const scoreModes = [
    "ktdk",
    "phieuhoc",
    "kiemtrabaicu",
    "baitaptuan",
    "ontap",
    "khobau",
    "dautruong",
  ];

  const getChipProps = (student) => {
    const id = student.maDinhDanh;
    const scoreData = studentScores[id] || {};
    const mode = getCurrentMode();

    const status = String(
      scoreData.TN_status ||
      studentStatus[id] ||
      scoreData.status ||
      ""
    ).trim();

    const getStatusChip = (value) => {
      return {
        "Hoàn thành tốt": {
          label: "T",
          color: "primary",
        },
        "Hoàn thành": {
          label: "H",
          color: "secondary",
        },
        "Chưa hoàn thành": {
          label: "C",
          color: "warning",
        },
      }[value] || null;
    };

    const getScoreChip = (value) => {
      if (
        value === null ||
        value === undefined ||
        value === "" ||
        !Number.isFinite(Number(value))
      ) {
        return null;
      }

      const score = Number(value);

      return {
        label: String(score),
        color:
          score >= 8.5
            ? "primary"
            : score >= 5
            ? "secondary"
            : "warning",
      };
    };

    // 1. KIỂM TRA ĐỊNH KỲ
    if (mode === "ktdk") {
      const diem =
        scoreData.lyThuyet ??
        scoreData.TN_diem ??
        null;

      if (diem == null) return null;

      const percent = Number(scoreData.lyThuyetPhanTram);

      let color = "warning";

      if (Number.isFinite(percent)) {
        if (percent >= 85) color = "primary";
        else if (percent >= 50) color = "secondary";
      }

      return {
        label: String(diem),
        color,
      };
    }

    // 2. PHIẾU HỌC TẬP
    if (mode === "phieuhoc") {
      return getScoreChip(
        scoreData.diem ?? scoreData.TN_diem
      );
    }

    // 3. KIỂM TRA BÀI CŨ
    if (mode === "kiemtrabaicu") {
      return getScoreChip(scoreData.TN_diem);
    }

    // 4. BÀI TẬP TUẦN
    // Điểm TN_diem đã được quy đổi về thang 10 trong onSnapshot.
    if (mode === "baitaptuan") {
      return getScoreChip(
        scoreData.TN_diem ?? scoreData.diem
      );
    }

    // 5. ÔN TẬP
    if (mode === "ontap") {
      const diem =
        scoreData.lyThuyet ??
        scoreData.diem ??
        scoreData.TN_diem ??
        null;

      if (
        diem === null ||
        diem === undefined ||
        diem === "" ||
        !Number.isFinite(Number(diem))
      ) {
        return null;
      }

      const score = Number(diem);

      return {
        label: String(score),
        color:
          score >= 8.5
            ? "primary"
            : score >= 5
            ? "secondary"
            : "warning",
      };
    }

    // 6. ĐÁNH GIÁ TUẦN
    if (mode === "danhgiatuan") {
      return getStatusChip(status);
    }

    // 7. ĐI TÌM KHO BÁU
    if (mode === "khobau") {
      return getScoreChip(
        scoreData.TN_diem ?? scoreData.diem
      );
    }

    // 8. ĐẤU TRƯỜNG TRI THỨC
    if (mode === "dautruong") {
      return getScoreChip(
        scoreData.DT_diem ??
        scoreData.diem ??
        scoreData.TN_diem
      );
    }

    return null;
  };

  return (
    <Grid container spacing={2} justifyContent="center">
      {Array.from({ length: 5 }).map((_, colIdx) => {
        const rows = Math.ceil(students.length / 5);

        const col = students.slice(
          colIdx * rows,
          (colIdx + 1) * rows
        );

        return (
          <Grid item key={colIdx}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {col.map((student) => {
                const isGhiChuDacBiet = [
                  "khuyết tật",
                  "chuyển trường",
                  "bỏ học",
                ].includes(
                  String(student.ghiChu || "")
                    .trim()
                    .toLowerCase()
                );

                const chipProps = getChipProps(student);

                return (
                  <Paper
                    key={student.maDinhDanh}
                    elevation={3}
                    onClick={() => {
                      const mode = getCurrentMode();

                      saveRecentStudent(student);

                      if (scoreModes.includes(mode)) {
                        setStudentForTracNghiem(student);
                      } else {
                        setStudentForDanhGia(student);
                      }
                    }}
                    sx={{
                      minWidth: 120,
                      width: {
                        xs: "75vw",
                        sm: "auto",
                      },
                      p: 2,
                      borderRadius: 2,
                      cursor: "pointer",
                      textAlign: "left",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      bgcolor: isGhiChuDacBiet
                        ? "#f3f3f3"
                        : "#ffffff",
                      transition: "0.2s",
                      boxShadow: 1,

                      "&:hover": {
                        transform: "scale(1.03)",
                        boxShadow: 4,
                        bgcolor: isGhiChuDacBiet
                          ? "#d6d6d6"
                          : "#f5f5f5",
                      },
                    }}
                  >
                    {/* TÊN HỌC SINH */}
                    <Typography
                      variant="subtitle2"
                      fontWeight="medium"
                      noWrap
                      sx={{
                        color: isGhiChuDacBiet
                          ? "red"
                          : "inherit",
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      {student.stt}. {student.hoVaTen}
                    </Typography>

                    {/* CHIP ĐIỂM / TRẠNG THÁI */}
                    {chipProps && (
                      <Chip
                        label={chipProps.label}
                        color={chipProps.color}
                        size="small"
                        sx={{
                          fontWeight: "bold",
                          borderRadius: "50%",
                          width: 28,
                          height: 28,
                          minWidth: 28,
                          flexShrink: 0,
                          "& .MuiChip-label": {
                            px: 0,
                          },
                        }}
                      />
                    )}
                  </Paper>
                );
              })}
            </Box>
          </Grid>
        );
      })}
    </Grid>
  );
}
