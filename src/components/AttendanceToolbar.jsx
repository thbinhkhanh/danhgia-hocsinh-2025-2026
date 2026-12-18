import React from "react";
import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip,
} from "@mui/material";
import CloseFullscreenIcon from "@mui/icons-material/CloseFullscreen";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import AttendanceDatePicker from "./AttendanceDatePicker";

const AttendanceToolbar = ({
  selectedClass,
  handleClassChange,
  classes,
  attendanceDate,
  setAttendanceDate,
  showMonth,
  setShowMonth,
  setAddingClass,
  handleOpenDeleteClassDialog,
  handleExportAbsentExcel,
  students,
  addingClass,
  newClass,
  setNewClass,
  handleAddClass,
}) => {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        mb: 2,
        gap: 2,
        flexWrap: "wrap",
        width: "100%",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1,
          width: "100%",
        }}
      >
        {/* HÀNG TRÊN */}

        <Box
          sx={{
            width: "100%",
            overflowX: {
              xs: "auto",
              sm: "visible",
            },
            overflowY: "hidden",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": {
              display: "none",
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexWrap: "nowrap",

              // Nội dung tự giãn theo tổng kích thước các control
              width: "max-content",

              // Khi đủ chỗ thì căn giữa
              margin: {
                xs: "0 auto",
                sm: "0 auto",
              },

              // Không để phần tử đầu tiên bị cắt
              paddingLeft: 1,
              paddingRight: 1,
            }}
          >
            <FormControl
              size="small"
              sx={{
                width: 80,
                flexShrink: 0,
                mt: 1,
              }}
            >
              <InputLabel>Lớp</InputLabel>

              <Select
                value={selectedClass}
                onChange={handleClassChange}
                label="Lớp"
                sx={{
                  height: 42,
                  backgroundColor: "#fff",
                  borderRadius: 1.5,
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                {classes.map((cls) => (
                  <MenuItem
                    key={cls}
                    value={cls}
                  >
                    {cls}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* ===============================
                LỊCH ĐIỂM DANH
            =============================== */}

            <AttendanceDatePicker
              attendanceDate={attendanceDate}
              setAttendanceDate={setAttendanceDate}
            />

            <Tooltip
              title={
                showMonth
                  ? "Thu gọn"
                  : "Xem điểm danh tháng"
              }
            >
              <IconButton
                onClick={() =>
                  setShowMonth((prev) => !prev)
                }
                sx={{
                  color: "#1976d2",
                  bgcolor: "rgba(25,118,210,0.1)",
                  width: 42,
                  height: 42,
                  flexShrink: 0,

                  "&:hover": {
                    bgcolor: "rgba(25,118,210,0.2)",
                  },
                }}
              >
                {showMonth ? (
                  <CloseFullscreenIcon />
                ) : (
                  <CalendarMonthIcon />
                )}
              </IconButton>
            </Tooltip>

            {/* THÊM LỚP */}

            {!showMonth && (
              <Tooltip title="Thêm lớp">
                <IconButton
                  onClick={() =>
                    setAddingClass(true)
                  }
                  sx={{
                    color: "#fff",
                    bgcolor: "#22c55e",
                    width: 30,
                    height: 30,
                    flexShrink: 0,

                    "&:hover": {
                      bgcolor: "#16a34a",
                    },
                  }}
                >
                  <AddIcon />
                </IconButton>
              </Tooltip>
            )}

            {/* XÓA LỚP */}

            {!showMonth && (
              <Tooltip title="Xóa lớp">
                <IconButton
                  onClick={handleOpenDeleteClassDialog}
                  sx={{
                    color: "#fff",
                    bgcolor: "#ef4444",
                    width: 30,
                    height: 30,
                    flexShrink: 0,

                    "&:hover": {
                      bgcolor: "#dc2626",
                    },
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
            )}

            {/* XUẤT EXCEL */}

            {showMonth && (
              <Tooltip title="Xuất Excel danh sách học sinh vắng">
                <IconButton
                  onClick={handleExportAbsentExcel}
                  disabled={students.length === 0}
                  sx={{
                    color: "#1976d2",
                    bgcolor: "rgba(25,118,210,0.1)",
                    width: 42,
                    height: 42,
                    flexShrink: 0,

                    "&:hover": {
                      bgcolor: "rgba(25,118,210,0.2)",
                    },
                  }}
                >
                  <FileDownloadIcon />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>

        {/* HÀNG THÊM LỚP */}

        {addingClass && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              ml: 5,
              flexWrap: "wrap",
            }}
          >
            <TextField
              size="small"
              label="Tên lớp"
              placeholder="VD: 4.1->4.6"
              value={newClass}
              onChange={(e) =>
                setNewClass(e.target.value)
              }
              sx={{
                width: 240,
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAddClass();
                }
              }}
            />

            <Button
              variant="contained"
              color="success"
              onClick={handleAddClass}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                borderRadius: "8px",
                px: 2,
              }}
            >
              Thêm
            </Button>

            <Button
              variant="outlined"
              onClick={() => {
                setAddingClass(false);
                setNewClass("");
              }}
              sx={{
                textTransform: "none",
                borderRadius: "8px",
                px: 2,
              }}
            >
              Hủy
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default AttendanceToolbar;