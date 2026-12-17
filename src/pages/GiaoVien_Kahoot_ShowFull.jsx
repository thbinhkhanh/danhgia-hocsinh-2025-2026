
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

                return (
                  <Paper
                    key={student.maDinhDanh}
                    elevation={3}
                    onClick={() => {
                      const mode = getMode(config);

                      saveRecentStudent(student);

                      if (
                        mode === "ktdk" ||
                        mode === "btt" ||
                        mode === "pht" ||
                        mode === "kiemtrabaicu"
                      ) {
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
                      }}
                    >
                      {student.stt}. {student.hoVaTen}
                    </Typography>

                    {/* TRẠNG THÁI */}

                    {(() => {
                      const mode = getMode(config);
                      let chipProps = null;

                      if (mode === "ktdk") {
                        const {
                          lyThuyet,
                          lyThuyetPhanTram,
                        } =
                          studentScores[
                            student.maDinhDanh
                          ] || {};

                        if (
                          lyThuyet != null &&
                          lyThuyetPhanTram != null
                        ) {
                          let color = "warning";

                          if (lyThuyetPhanTram >= 85) {
                            color = "primary";
                          } else if (
                            lyThuyetPhanTram >= 50
                          ) {
                            color = "secondary";
                          }

                          chipProps = {
                            label: String(lyThuyet),
                            color,
                          };
                        }
                      } else if (mode === "pht") {
                        const diem =
                          studentScores[
                            student.maDinhDanh
                          ]?.diem ??
                          studentScores[
                            student.maDinhDanh
                          ]?.TN_diem ??
                          null;

                        if (
                          diem !== null &&
                          !Number.isNaN(Number(diem))
                        ) {
                          const score = Number(diem);

                          chipProps = {
                            label: convertPercentToScore(score),
                            color:
                              score >= 80
                                ? "primary"
                                : score >= 50
                                ? "secondary"
                                : "warning",
                          };
                        }
                      } else if (
                        mode === "kiemtrabaicu"
                      ) {
                        const diem =
                          studentScores[
                            student.maDinhDanh
                          ]?.TN_diem ?? null;

                        if (
                          diem !== null &&
                          !Number.isNaN(Number(diem))
                        ) {
                          const score = Number(diem);

                          chipProps = {
                            label: convertPercentToScore(score),
                            color:
                              score >= 80
                                ? "primary"
                                : score >= 50
                                ? "secondary"
                                : "warning",
                          };
                        }
                      } else if (mode === "btt") {
                        const m = (
                          studentScores[
                            student.maDinhDanh
                          ]?.TN_status || ""
                        ).trim();

                        chipProps = {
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
                        }[m] || null;
                      } else if (mode === "dgt") {
                        const s = String(
                          studentStatus[
                            student.maDinhDanh
                          ] || ""
                        ).trim();

                        chipProps = {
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
                        }[s] || null;
                      }

                      return (
                        chipProps && (
                          <Chip
                            key={`chip-${student.maDinhDanh}-${mode}`}
                            label={chipProps.label}
                            color={chipProps.color}
                            size="small"
                            sx={{
                              fontWeight: "bold",
                              borderRadius: "50%",
                              width: 28,
                              height: 28,
                              minWidth: 0,
                            }}
                          />
                        )
                      );
                    })()}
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
