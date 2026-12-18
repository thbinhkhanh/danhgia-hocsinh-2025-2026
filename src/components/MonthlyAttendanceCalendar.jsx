import React from "react";
import dayjs from "dayjs";
import {
  Box,
  Paper,
  Typography,
} from "@mui/material";

const MonthlyAttendanceCalendar = ({
  monthStart,
  monthDays,
  monthlyDaySummary,
  attendanceDate,
  handleSelectMonthDate,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        width: "100%",
        maxWidth: 700,
        mx: "auto",
        border: "1px solid #e2e8f0",
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      {/* THỨ */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns:
            "repeat(7, 1fr)",
          bgcolor: "#1976d2",
        }}
      >
        {[
          "T2",
          "T3",
          "T4",
          "T5",
          "T6",
          "T7",
          "CN",
        ].map((day) => (
          <Box
            key={day}
            sx={{
              py: 1,
              textAlign: "center",
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {day}
          </Box>
        ))}
      </Box>

      {/* NGÀY */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns:
            "repeat(7, 1fr)",
        }}
      >
        {/* Ô TRỐNG TRƯỚC NGÀY 01 */}
        {Array.from({
          length:
            (monthStart.day() + 6) %
            7,
        }).map((_, index) => (
          <Box
            key={`empty-${index}`}
            sx={{
              minHeight: {
                xs: 58,
                sm: 72,
              },
              borderRight:
                "1px solid #e2e8f0",
              borderBottom:
                "1px solid #e2e8f0",
              bgcolor: "#f8fafc",
            }}
          />
        ))}

        {monthDays.map((date) => {
          const summary =
            monthlyDaySummary[
              date
            ] || {
              absentCount: 0,
              students: [],
            };

          const isSelected =
            date === attendanceDate;

          const dateObj =
            dayjs(date);

          return (
            <Box
              key={date}
              onClick={() =>
                handleSelectMonthDate(
                  date
                )
              }
              sx={{
                minHeight: {
                  xs: 58,
                  sm: 72,
                },
                p: {
                  xs: 0.7,
                  sm: 1,
                },
                borderRight:
                  "1px solid #e2e8f0",
                borderBottom:
                  "1px solid #e2e8f0",

                cursor: "pointer",

                bgcolor: isSelected
                  ? "rgba(25,118,210,0.08)"
                  : "#fff",

                "&:hover": {
                  bgcolor:
                    "rgba(25,118,210,0.12)",
                },
              }}
            >
              {/* SỐ NGÀY */}
              <Typography
                sx={{
                  fontWeight: 500,
                  fontSize: {
                    xs: 14,
                    sm: 16,
                  },
                  color:
                    dateObj.day() === 0
                      ? "#d32f2f"
                      : "#1e293b",
                }}
              >
                {dateObj.format("D")}
              </Typography>

              {/* CÓ HỌC SINH VẮNG */}
              {summary.absentCount >
                0 && (
                <Box
                  sx={{
                    mt: 0.5,
                    display: "flex",
                    alignItems:
                      "center",
                    gap: 0.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: {
                        xs: 11,
                        sm: 12,
                      },
                      fontWeight: 700,
                      color: "#d32f2f",
                    }}
                  >
                    ✕{" "}
                    {
                      summary.absentCount
                    }
                  </Typography>
                </Box>
              )}

              {/* KHÔNG CÓ AI VẮNG */}
              {summary.absentCount ===
                0 && (
                <Typography
                  sx={{
                    mt: 0.5,
                    fontSize: 11,
                    color: "#94a3b8",
                  }}
                >
                  —
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
};

export default MonthlyAttendanceCalendar;