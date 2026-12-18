import React from "react";
import {
  Box,
  Button,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

const StudentAttendanceTable = ({
  students,
  attendance,
  setHoveredHS,
  setSelectedHS,
  handleAttendanceChange,
  selectedHS,
  hoveredHS,
  setIsAdding,
  setEditingStudent,
  setNewName,
  setNewMaDinhDanh,
  setNewGhiChu,
  handleEditStudent,
  setStudentToDelete,
  setDeleteDialogOpen,
}) => {
  return (
    <TableContainer
      component={Paper}
      sx={{
        boxShadow: "none",
        border: "1px solid rgba(0,0,0,0.12)",
        overflowX: "auto",
      }}
    >
      <Table
        size="small"
        sx={{
          tableLayout: "fixed",
          minWidth: 630,
          borderCollapse: "separate",
          borderSpacing: 0,
        }}
      >
        <TableHead>
          <TableRow>
            {/* =================================================
                STT
            ================================================= */}
            <TableCell
              align="center"
              sx={{
                width: 50,
                minWidth: 50,
                maxWidth: 50,

                bgcolor: "#1976d2",
                color: "#fff",
                border:
                  "1px solid rgba(255,255,255,0.4)",

                fontWeight: 400,

                position: {
                  xs: "static",
                  sm: "sticky",
                },
                left: 0,
                top: {
                  xs: "auto",
                  sm: 0,
                },
                zIndex: {
                  xs: "auto",
                  sm: 12,
                },
              }}
            >
              STT
            </TableCell>

            {/* =================================================
                MÃ ĐỊNH DANH
            ================================================= */}
            <TableCell
              align="center"
              sx={{
                width: 120,
                minWidth: 120,
                maxWidth: 120,

                bgcolor: "#1976d2",
                color: "#fff",
                border:
                  "1px solid rgba(255,255,255,0.4)",
                fontWeight: 700,

                position: {
                  xs: "static",
                  sm: "sticky",
                },
                left: 50,
                top: {
                  xs: "auto",
                  sm: 0,
                },
                zIndex: {
                  xs: "auto",
                  sm: 12,
                },
              }}
            >
              MÃ ĐỊNH DANH
            </TableCell>

            {/* =================================================
                HỌ VÀ TÊN
            ================================================= */}
            <TableCell
              sx={{
                width: 220,
                minWidth: 220,
                maxWidth: 220,

                bgcolor: "#1976d2",
                color: "#fff",
                border:
                  "1px solid rgba(255,255,255,0.4)",
                fontWeight: 700,
                textAlign: "center",

                position: {
                  xs: "static",
                  sm: "sticky",
                },
                left: 170,
                top: {
                  xs: "auto",
                  sm: 0,
                },
                zIndex: {
                  xs: "auto",
                  sm: 11,
                },
              }}
            >
              HỌ VÀ TÊN
            </TableCell>

            {/* =================================================
                ĐIỂM DANH
            ================================================= */}
            <TableCell
              align="center"
              sx={{
                width: 110,
                minWidth: 110,
                maxWidth: 110,

                bgcolor: "#1976d2",
                color: "#fff",
                border:
                  "1px solid rgba(255,255,255,0.4)",
                fontWeight: 700,
              }}
            >
              ĐIỂM DANH
            </TableCell>

            {/* =================================================
                ĐIỀU CHỈNH
            ================================================= */}
            <TableCell
              align="center"
              sx={{
                width: 130,
                minWidth: 130,
                maxWidth: 130,

                bgcolor: "#1976d2",
                color: "#fff",
                border:
                  "1px solid rgba(255,255,255,0.4)",
                fontWeight: 700,
              }}
            >
              ĐIỀU CHỈNH
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {students.map((s) => {
            const isSpecialStudent = [
              "khuyết tật",
              "chuyển trường",
              "bỏ học",
            ].includes(
              String(s.ghiChu || "")
                .trim()
                .toLowerCase()
            );

            const isAbsent =
              !!attendance[s.maDinhDanh];

            return (
              <TableRow
                key={s.maDinhDanh}
                onMouseEnter={() =>
                  setHoveredHS(s.maDinhDanh)
                }
                onMouseLeave={() =>
                  setHoveredHS(null)
                }
                sx={{
                  backgroundColor: isSpecialStudent
                    ? "#f3f3f3"
                    : "inherit",

                  color: isSpecialStudent
                    ? "red"
                    : "inherit",

                  "& td": {
                    color: isSpecialStudent
                      ? "red"
                      : "inherit",
                  },

                  "&:hover": {
                    backgroundColor: isSpecialStudent
                      ? "#d6d6d6"
                      : "rgba(25,118,210,0.05)",
                  },
                }}
              >
                {/* STT */}
                <TableCell
                  align="center"
                  sx={{
                    width: 40,
                    border:
                      "1px solid rgba(0,0,0,0.12)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {s.stt}
                </TableCell>

                {/* MÃ */}
                <TableCell
                  align="center"
                  sx={{
                    width: 120,
                    border:
                      "1px solid rgba(0,0,0,0.12)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {s.maDinhDanh}
                </TableCell>

                {/* HỌ TÊN */}
                <TableCell
                  onClick={() => {
                    // 📱 Chọn học sinh trên điện thoại
                    setSelectedHS((prev) =>
                      prev === s.maDinhDanh
                        ? null
                        : s.maDinhDanh
                    );
                  }}
                  sx={{
                    width: 220,
                    border:
                      "1px solid rgba(0,0,0,0.12)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",

                    cursor: {
                      xs: "pointer",
                      sm: "default",
                    },

                    userSelect: "none",
                    WebkitTapHighlightColor:
                      "transparent",
                  }}
                >
                  {s.hoVaTen}
                </TableCell>

                {/* =================================================
                    ĐIỂM DANH
                ================================================= */}
                <TableCell
                  align="center"
                  sx={{
                    width: 110,
                    minWidth: 110,
                    border:
                      "1px solid rgba(0,0,0,0.12)",
                    height: 30,
                  }}
                >
                  <Button
                    variant={
                      isAbsent
                        ? "contained"
                        : "outlined"
                    }
                    color={
                      isAbsent
                        ? "error"
                        : "success"
                    }
                    onClick={() =>
                      handleAttendanceChange(
                        s.maDinhDanh,
                        !isAbsent
                      )
                    }
                    sx={{
                      minWidth: {
                        xs: 75,
                        sm: 90,
                      },
                      height: 32,
                      px: 1,
                      borderRadius: 1.5,
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: "none",
                    }}
                  >
                    {isAbsent
                      ? "VẮNG"
                      : "CÓ MẶT"}
                  </Button>
                </TableCell>

                {/* =================================================
                    ĐIỀU CHỈNH
                ================================================= */}
                <TableCell
                  align="center"
                  sx={{
                    width: 130,
                    minWidth: 130,
                    border:
                      "1px solid rgba(0,0,0,0.12)",
                    height: 30,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "center",
                      gap: 0.5,

                      // 📱 MOBILE:
                      // hiện khi chọn tên học sinh
                      //
                      // 💻 DESKTOP:
                      // hiện khi rê chuột
                      visibility: {
                        xs:
                          selectedHS ===
                          s.maDinhDanh
                            ? "visible"
                            : "hidden",

                        sm:
                          hoveredHS ===
                          s.maDinhDanh
                            ? "visible"
                            : "hidden",
                      },
                    }}
                  >
                    {/* THÊM */}
                    <IconButton
                      size="small"
                      color="success"
                      onClick={() => {
                        setIsAdding(true);
                        setEditingStudent(null);
                        setNewName("");
                        setNewMaDinhDanh("");
                        setNewGhiChu("");
                      }}
                    >
                      <PersonAddIcon fontSize="small" />
                    </IconButton>

                    {/* SỬA */}
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() =>
                        handleEditStudent(s)
                      }
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>

                    {/* XÓA */}
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => {
                        setStudentToDelete(s);
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default StudentAttendanceTable;