import React from "react";
import {
  Box,
  Paper,
  Typography,
} from "@mui/material";
import GroupIcon from "@mui/icons-material/Group";
import GroupsIcon from "@mui/icons-material/Groups";

const RecentStudentsSection = ({
  config,
  recentStudents,
  showAll,
  handleRecentStudentClick,
  selectedClass,
  setShowAll,
}) => {
  if (
    !config?.hienThiTenGanDay ||
    recentStudents.length === 0 ||
    showAll
  ) {
    return null;
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1200,
        mx: "auto",
        mb: 4,
      }}
    >
      <Typography
        sx={{
          fontSize: 24,
          fontWeight: 600,
          color: "#0f172a",
        }}
      >
        Học sinh gần đây
      </Typography>

      <Typography
        sx={{
          fontSize: 14,
          color: "#64748b",
          mt: 0.5,
          mb: 3,
        }}
      >
        Truy cập nhanh học sinh vừa thao tác
      </Typography>

      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2.5,
          overflowX: { xs: "visible", sm: "auto" },
          overflowY: "visible",
          pb: 1,
          scrollSnapType: { xs: "none", sm: "x mandatory" },

          "&::-webkit-scrollbar": {
            height: 8,
          },

          "&::-webkit-scrollbar-thumb": {
            background: "#cbd5e1",
            borderRadius: 999,
          },
        }}
      >
        {recentStudents.slice(0, 4).map((student, index) => (
          <Paper
            key={student.maDinhDanh}
            onClick={() => handleRecentStudentClick(student)}
            elevation={0}
            sx={{
              flexShrink: 0,
              width: { xs: "100%", sm: 260 },
              minWidth: { xs: "100%", sm: 260 },
              borderRadius: "30px",
              cursor: "pointer",
              overflow: "hidden",
              position: "relative",
              border: "1px solid rgba(226,232,240,.9)",
              background: "linear-gradient(180deg,#ffffff,#f8fbff)",
              boxShadow: "0 8px 28px rgba(15,23,42,.06)",
              transition: ".25s ease",

              "&:hover": {
                boxShadow: "0 18px 40px rgba(37,99,235,.16)",
                borderColor: "#93c5fd",
              },

              "&::before": {
                content: '""',
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 6,
                background:
                  index % 2 === 0
                    ? "linear-gradient(90deg,#2563eb,#60a5fa)"
                    : "linear-gradient(90deg,#7c3aed,#a78bfa)",
              },
            }}
          >
            <Box sx={{ p: 2.5, textAlign: "center" }}>
              <Box
                sx={{
                  width: 72,
                  height: 72,
                  borderRadius: "24px",
                  mx: "auto",
                  mb: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background:
                    index % 2 === 0
                      ? "linear-gradient(135deg,#2563eb,#60a5fa)"
                      : "linear-gradient(135deg,#7c3aed,#a78bfa)",
                  boxShadow: "0 14px 30px rgba(37,99,235,.22)",
                }}
              >
                <GroupIcon sx={{ color: "#fff", fontSize: 34 }} />
              </Box>

              <Typography
                sx={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#0f172a",
                  textTransform: "uppercase",
                  minHeight: 48,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {student.hoVaTen}
              </Typography>

              <Typography
                sx={{
                  mt: 1,
                  fontSize: 13,
                  color: "#64748b",
                  fontWeight: 600,
                }}
              >
                Học sinh lớp {selectedClass}
              </Typography>

              <Box sx={{ mt: 1.5, textAlign: "center" }}>
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    px: 1.2,
                    py: 0.35,
                    borderRadius: "14px",
                    background: "#eff6ff",
                    color: "#2563eb",
                    fontWeight: 700,
                    fontSize: 14,
                    border: "1px solid #dbeafe",
                  }}
                >
                  STT: {student.stt}
                </Box>
              </Box>

              <Box
                sx={{
                  mt: 2.5,
                  py: 1.2,
                  borderRadius: "16px",
                  fontWeight: 700,
                  fontSize: 14,
                  color: "#2563eb",
                  background: "#eff6ff",
                  transition: ".2s",
                }}
              >
                Bắt đầu làm bài
              </Box>
            </Box>
          </Paper>
        ))}
      </Box>

      {/* XEM TOÀN BỘ LỚP */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-start",
          mt: 3,
        }}
      >
        <Box
          onClick={() => {
            if (!selectedClass) return;
            setShowAll(true);
          }}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: 3,
            py: 1.6,
            borderRadius: "18px",
            cursor: "pointer",
            background: selectedClass
              ? "linear-gradient(135deg,#eff6ff,#f8fbff)"
              : "#e5e7eb",
            border: "1px solid #dbeafe",
            boxShadow: "0 8px 22px rgba(37,99,235,.12)",
            opacity: selectedClass ? 1 : 0.5,
            pointerEvents: selectedClass ? "auto" : "none",
          }}
        >
          <GroupsIcon sx={{ color: "#2563eb", fontSize: 28 }} />

          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 700,
              color: "#2563eb",
            }}
          >
            Xem toàn bộ lớp
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default RecentStudentsSection;