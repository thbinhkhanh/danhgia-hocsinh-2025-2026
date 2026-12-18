import React from "react";
import {
  Box,
  Grid,
  Paper,
  Typography,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";

const AllStudentsSection = ({
  config,
  recentStudents,
  showAll,
  columns,
  handleClassStudentClick,
  setShowAll,
}) => {
  if (
    config?.hienThiTenGanDay &&
    recentStudents.length > 0 &&
    !showAll
  ) {
    return null;
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1300,
        mx: "auto",
        mb: 4,
      }}
    >
      <Grid container spacing={2} justifyContent="center">
        {columns.map((col, colIdx) => (
          <Grid item key={colIdx}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {col.map((student) => (
                <Paper
                  key={student.maDinhDanh}
                  elevation={3}
                  sx={{
                    minWidth: 120,
                    width: { xs: "75vw", sm: "auto" },
                    p: 2,
                    borderRadius: 2,
                    cursor: "pointer",
                    textAlign: "left",
                    bgcolor: "#ffffff",
                    transition: "0.2s",

                    "&:hover": {
                      transform: "scale(1.03)",
                      boxShadow: 4,
                      bgcolor: "#f5f5f5",
                    },
                  }}
                  onClick={() => handleClassStudentClick(student)}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      fontWeight="medium"
                    >
                      {student.stt}. {student.hoVaTen}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Box>
          </Grid>
        ))}
      </Grid>

      {/* CHUYỂN VỀ GẦN ĐÂY */}
      {config?.hienThiTenGanDay &&
        recentStudents.length > 0 && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-start",
              mt: 3,
            }}
          >
            <Box
              onClick={() => setShowAll(false)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 3,
                py: 1.6,
                borderRadius: "18px",
                cursor: "pointer",
                background: "linear-gradient(135deg,#eff6ff,#f8fbff)",
                border: "1px solid #dbeafe",
                boxShadow: "0 8px 22px rgba(37,99,235,.12)",
                transition: ".2s",

                "&:hover": {
                  boxShadow: "0 12px 30px rgba(37,99,235,.18)",
                },
              }}
            >
              <HistoryIcon
                sx={{
                  color: "#2563eb",
                  fontSize: 28,
                }}
              />

              <Typography
                sx={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#2563eb",
                }}
              >
                Chế độ xem: Gần đây
              </Typography>
            </Box>
          </Box>
        )}
    </Box>
  );
};

export default AllStudentsSection;