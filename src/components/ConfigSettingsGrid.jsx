import React from "react";
import {
  Box,
  Checkbox,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import SettingsIcon from "@mui/icons-material/Settings";
import VisibilityIcon from "@mui/icons-material/Visibility";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import AssignmentIcon from "@mui/icons-material/Assignment";
import ExploreIcon from "@mui/icons-material/Explore";

const ConfigSettingsGrid = ({
  selectedSemester,
  handleSemesterChange,
  selectedYear,
  handleYearChange,
  subject,
  handleSubjectChange,
  selectedClass,
  handleClassChange,
  classes,
  selectedWeek,
  handleWeekChange,
  timeInput,
  handleTimeLimitChange,
  config,
  updateFirestoreAndContext,
}) => {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          md: "minmax(0, 1.08fr) minmax(0, .92fr)",
        },
        gap: { xs: 1.8, sm: 2.4 },
        p: { xs: 1.4, sm: 2.5, md: 3 },
        background:
          "linear-gradient(180deg, #fbfdff 0%, #f6f9fe 100%)",
      }}
    >
      {/* ================= LEFT COLUMN ================= */}
      <Box sx={{ minWidth: 0 }}>
        {/* ===== CẤU HÌNH HIỂN THỊ ===== */}
        <Box
          sx={{
            p: { xs: 1.7, sm: 2.2 },
            border: "1px solid #e3ebf6",
            borderRadius: "16px",
            mb: 2,
            bgcolor: "#fff",
            boxShadow: "0 4px 16px rgba(30,64,110,.045)",
            transition: "box-shadow .2s ease",
            "&:hover": {
              boxShadow: "0 8px 24px rgba(30,64,110,.075)",
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 2 }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: "10px",
                bgcolor: "#eaf3ff",
                color: "#1976d2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TuneIcon sx={{ fontSize: 19 }} />
            </Box>

            <Typography
              fontWeight={800}
              sx={{ color: "#183b65", fontSize: 15.5 }}
            >
              Cấu hình hiển thị
            </Typography>
          </Stack>

          <Stack spacing={1.8}>
            {/* Học kỳ / Năm học */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1.5,
              }}
            >
              <FormControl
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#fbfdff",
                  },
                }}
              >
                <InputLabel>Học kỳ</InputLabel>

                <Select
                  label="Học kỳ"
                  value={selectedSemester}
                  onChange={handleSemesterChange}
                >
                  <MenuItem value="Giữa kỳ I">Giữa kỳ I</MenuItem>
                  <MenuItem value="Cuối kỳ I">Cuối kỳ I</MenuItem>
                  <MenuItem value="Giữa kỳ II">Giữa kỳ II</MenuItem>
                  <MenuItem value="Cuối năm">Cuối năm</MenuItem>
                </Select>
              </FormControl>

              <FormControl
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#fbfdff",
                  },
                }}
              >
                <InputLabel>Năm học</InputLabel>

                <Select
                  label="Năm học"
                  value={selectedYear}
                  onChange={handleYearChange}
                >
                  {Array.from({ length: 5 }, (_, i) => {
                    const start = 2025 + i;
                    return `${start}-${start + 1}`;
                  }).map((year) => (
                    <MenuItem key={year} value={year}>
                      {year}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {/* Môn học / Lớp */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1.5,
              }}
            >
              <FormControl
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#fbfdff",
                  },
                }}
              >
                <InputLabel>Môn học</InputLabel>

                <Select
                  label="Môn học"
                  value={subject}
                  onChange={handleSubjectChange}
                >
                  <MenuItem value="Tin học">Tin học</MenuItem>
                  <MenuItem value="Công nghệ">Công nghệ</MenuItem>
                </Select>
              </FormControl>

              <FormControl
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#fbfdff",
                  },
                }}
              >
                <InputLabel>Lớp</InputLabel>

                <Select
                  label="Lớp"
                  value={selectedClass}
                  onChange={handleClassChange}
                >
                  {classes.map((cls) => (
                    <MenuItem key={cls} value={cls}>
                      {cls}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {/* Tuần / Thời gian */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1.5,
              }}
            >
              <FormControl
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#fbfdff",
                  },
                }}
              >
                <InputLabel>Tuần</InputLabel>

                <Select
                  label="Tuần"
                  value={selectedWeek}
                  onChange={handleWeekChange}
                >
                  {(
                    selectedSemester === "Giữa kỳ I" ||
                    selectedSemester === "Cuối kỳ I"
                      ? Array.from({ length: 18 }, (_, i) => i + 1)
                      : Array.from({ length: 17 }, (_, i) => i + 19)
                  ).map((week) => (
                    <MenuItem key={week} value={week}>
                      Tuần {week}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Thời gian (phút)"
                type="number"
                size="small"
                value={timeInput}
                onChange={(e) =>
                  handleTimeLimitChange(e.target.value)
                }
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#fbfdff",
                  },
                }}
                inputProps={{
                  min: 1,
                  style: { textAlign: "center" },
                }}
              />
            </Box>
          </Stack>
        </Box>

        {/* ===== HỆ THỐNG ===== */}
        <Box
          sx={{
            p: { xs: 1.7, sm: 2.2 },
            border: "1px solid #e3ebf6",
            borderRadius: "16px",
            mb: 2,
            bgcolor: "#fff",
            boxShadow: "0 4px 16px rgba(30,64,110,.045)",
            transition: "box-shadow .2s ease",
            "&:hover": {
              boxShadow: "0 8px 24px rgba(30,64,110,.075)",
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 1.2 }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: "10px",
                bgcolor: "#eaf8f0",
                color: "#15945a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <SettingsIcon sx={{ fontSize: 19 }} />
            </Box>

            <Typography
              fontWeight={800}
              sx={{ color: "#183b65", fontSize: 15.5 }}
            >
              Hệ thống
            </Typography>
          </Stack>

          <Stack
            spacing={0.3}
            sx={{
              "& .MuiFormControlLabel-root": {
                mx: 0,
                minHeight: 38,
                borderRadius: "9px",
                px: 0.5,
                transition: "background .18s",
                "&:hover": {
                  bgcolor: "#f6f9fd",
                },
              },
              "& .MuiCheckbox-root": {
                color: "#8aa2bf",
                "&.Mui-checked": {
                  color: "#1976d2",
                },
              },
              "& .MuiFormControlLabel-label": {
                fontSize: 13.5,
                color: "#40566f",
              },
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={config.hienThiTenGanDay || false}
                  onChange={(e) =>
                    updateFirestoreAndContext(
                      "hienThiTenGanDay",
                      e.target.checked
                    )
                  }
                />
              }
              label="Hiển thị tên gần đây"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={config.giaoDien === "kahoot"}
                  onChange={(e) =>
                    updateFirestoreAndContext(
                      "giaoDien",
                      e.target.checked ? "kahoot" : "dang_nhap"
                    )
                  }
                />
              }
              label="Giao diện Kahoot"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={config.khoaHeThong || false}
                  onChange={(e) =>
                    updateFirestoreAndContext(
                      "khoaHeThong",
                      e.target.checked
                    )
                  }
                  color="error"
                />
              }
              label={
                <Typography
                  sx={{
                    color: "#d32f2f",
                    fontWeight: 600,
                    fontSize: 13.5,
                  }}
                >
                  Khóa hệ thống
                </Typography>
              }
            />
          </Stack>
        </Box>

        {/* ===== HIỂN THỊ KẾT QUẢ ===== */}
        <Box
          sx={{
            p: { xs: 1.7, sm: 2.2 },
            border: "1px solid #e3ebf6",
            borderRadius: "16px",
            bgcolor: "#fff",
            boxShadow: "0 4px 16px rgba(30,64,110,.045)",
            transition: "box-shadow .2s ease",
            "&:hover": {
              boxShadow: "0 8px 24px rgba(30,64,110,.075)",
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 1.2 }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: "10px",
                bgcolor: "#fff5e8",
                color: "#e58a19",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <VisibilityIcon sx={{ fontSize: 19 }} />
            </Box>

            <Typography
              fontWeight={800}
              sx={{ color: "#183b65", fontSize: 15.5 }}
            >
              Hiển thị kết quả
            </Typography>
          </Stack>

          <Stack
            spacing={0.3}
            sx={{
              "& .MuiFormControlLabel-root": {
                mx: 0,
                minHeight: 38,
                borderRadius: "9px",
                px: 0.5,
                transition: "background .18s",
                "&:hover": {
                  bgcolor: "#f6f9fd",
                },
              },
              "& .MuiCheckbox-root": {
                color: "#8aa2bf",
                "&.Mui-checked": {
                  color: "#1976d2",
                },
              },
              "& .MuiFormControlLabel-label": {
                fontSize: 13.5,
                color: "#40566f",
              },
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={config.choXemDiem || false}
                  onChange={(e) =>
                    updateFirestoreAndContext(
                      "choXemDiem",
                      e.target.checked
                    )
                  }
                />
              }
              label="Cho xem điểm"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={config.choXemDapAn || false}
                  onChange={(e) =>
                    updateFirestoreAndContext(
                      "choXemDapAn",
                      e.target.checked
                    )
                  }
                />
              }
              label="Cho xem đáp án"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={config.xuatFileBaiLam || false}
                  onChange={(e) =>
                    updateFirestoreAndContext(
                      "xuatFileBaiLam",
                      e.target.checked
                    )
                  }
                />
              }
              label="Xuất file bài làm"
            />
          </Stack>
        </Box>
      </Box>

      {/* ================= RIGHT COLUMN ================= */}
      <Box sx={{ minWidth: 0 }}>
        {/* ===== LOẠI ĐÁNH GIÁ ===== */}
        <Box
          sx={{
            p: { xs: 1.7, sm: 2.2 },
            border: "1px solid #e3ebf6",
            borderRadius: "16px",
            mb: 2,
            bgcolor: "#fff",
            boxShadow: "0 4px 16px rgba(30,64,110,.045)",
            transition: "box-shadow .2s ease",
            "&:hover": {
              boxShadow: "0 8px 24px rgba(30,64,110,.075)",
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 1.4 }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: "10px",
                bgcolor: "#f0edff",
                color: "#7954c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FactCheckIcon sx={{ fontSize: 19 }} />
            </Box>

            <Box>
              <Typography
                fontWeight={800}
                sx={{ color: "#183b65", fontSize: 15.5 }}
              >
                Loại đánh giá
              </Typography>
              <Typography
                sx={{ fontSize: 11, color: "#8a9bb0", mt: 0.2 }}
              >
                Chọn một hoạt động để áp dụng
              </Typography>
            </Box>
          </Stack>

          <RadioGroup
            sx={{
              ml: 0,
              gap: 0.35,
              "& .MuiFormControlLabel-root": {
                mx: 0,
                minHeight: 37,
                px: 1,
                borderRadius: "9px",
                transition: "background .18s ease",
                "&:hover": {
                  background: "#f3f7fd",
                },
              },
              "& .MuiRadio-root": {
                color: "#9aacc0",
                "&.Mui-checked": {
                  color: "#1976d2",
                },
              },
              "& .MuiFormControlLabel-label": {
                fontSize: 13.5,
                color: "#40566f",
                fontWeight: 500,
                lineHeight: 1.5,
              },
            }}
            value={
              config.diTimKhoBau ||
              config.examType === "treasure-map" ||
              config.loaiKiemTra === "treasure-map"
                ? "diTimKhoBau"
                : config.dauTruongTriThuc ||
                  config.examType === "knowledge-arena" ||
                  config.loaiKiemTra === "knowledge-arena"
                ? "dauTruongTriThuc"
                : config.danhGiaTuan
                ? "danhGiaTuan"
                : config.phieuHocTap
                ? "phieuHocTap"
                : config.kiemTraBaiCu
                ? "kiemTraBaiCu"
                : config.baiTapTuan
                ? "baiTapTuan"
                : config.kiemTraDinhKi
                ? "kiemTraDinhKi"
                : config.onTap ||
                  config.examType === "ontap" ||
                  config.loaiKiemTra === "ontap"
                ? "onTap"
                : ""
            }
            onChange={async (e) => {
              const v = e.target.value;

              const activityCode =
                v === "danhGiaTuan"
                  ? "danhgia"
                  : v === "phieuHocTap"
                  ? "phieuhoctap"
                  : v === "kiemTraBaiCu"
                  ? "kiemtrabaicu"
                  : v === "baiTapTuan"
                  ? "baitap"
                  : v === "kiemTraDinhKi"
                  ? "kiemtra"
                  : v === "onTap"
                  ? "ontap"
                  : v === "diTimKhoBau"
                  ? "treasure-map"
                  : v === "dauTruongTriThuc"
                  ? "knowledge-arena"
                  : "";

              const newConfig = {
                danhGiaTuan: v === "danhGiaTuan",
                phieuHocTap: v === "phieuHocTap",
                kiemTraBaiCu: v === "kiemTraBaiCu",
                baiTapTuan: v === "baiTapTuan",
                kiemTraDinhKi: v === "kiemTraDinhKi",
                onTap: v === "onTap",

                diTimKhoBau: v === "diTimKhoBau",
                dauTruongTriThuc: v === "dauTruongTriThuc",

                examType: activityCode,
                loaiKiemTra: activityCode,
              };

              await updateFirestoreAndContext(null, newConfig);
            }}
          >
            {/* CÁC LOẠI ĐÁNH GIÁ HIỆN CÓ */}
            <FormControlLabel
              value="kiemTraBaiCu"
              control={<Radio size="small" />}
              label="Kiểm tra bài cũ"
            />

            <FormControlLabel
              value="baiTapTuan"
              control={<Radio size="small" />}
              label="Bài tập tuần"
            />

            <FormControlLabel
              value="danhGiaTuan"
              control={<Radio size="small" />}
              label="Đánh giá tuần"
            />

            <FormControlLabel
              value="kiemTraDinhKi"
              control={<Radio size="small" />}
              label="Kiểm tra định kì"
            />

            <FormControlLabel
              value="onTap"
              control={<Radio size="small" />}
              label="Ôn tập"
            />

            <Divider sx={{ my: 1.2, borderColor: "#e8eef6" }} />

            {/* PHIẾU HỌC TẬP */}
            <Box
              sx={{
                p: 1.35,
                mb: 1,
                borderRadius: "13px",
                border: "1px solid",
                borderColor: config.phieuHocTap ? "#8ed1b2" : "#e1f0e9",
                background: config.phieuHocTap
                  ? "linear-gradient(110deg,#eafaf2,#f6fcf9)"
                  : "#fbfefd",
                boxShadow: config.phieuHocTap
                  ? "0 4px 14px rgba(26,135,84,.10)"
                  : "none",
                transition: "all .2s ease",
                "&:hover": {
                  borderColor: "#8ed1b2",
                  background: "#f1fbf6",
                },
              }}
            >
              <FormControlLabel
                value="phieuHocTap"
                control={
                  <Radio
                    size="small"
                    sx={{
                      color: "#1a8754",
                      "&.Mui-checked": { color: "#1a8754" },
                    }}
                  />
                }
                label={
                  <Stack direction="row" alignItems="center" spacing={1.2}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: "10px",
                        bgcolor: "#dcf5e8",
                        color: "#1a8754",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <AssignmentIcon sx={{ fontSize: 21 }} />
                    </Box>

                    <Box>
                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: "#40566f",
                          lineHeight: 1.5,
                        }}
                      >
                        Phiếu học tập
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: "#40566f",
                          lineHeight: 1.5,
                          mt: 0.25,
                        }}
                      >
                        Hoạt động luyện tập và củng cố kiến thức
                      </Typography>
                    </Box>
                  </Stack>
                }
                sx={{
                  m: 0,
                  width: "100%",
                  "& .MuiFormControlLabel-label": {
                    flex: 1,
                  },
                }}
              />
            </Box>

            {/* ĐI TÌM KHO BÁU */}
            <Box
              sx={{
                p: 1.35,
                mb: 1,
                borderRadius: "13px",
                border: "1px solid",
                borderColor:
                  config.diTimKhoBau ||
                  config.examType === "treasure-map" ||
                  config.loaiKiemTra === "treasure-map"
                    ? "#91c5ff"
                    : "#e1ebf7",
                background:
                  config.diTimKhoBau ||
                  config.examType === "treasure-map" ||
                  config.loaiKiemTra === "treasure-map"
                    ? "linear-gradient(110deg,#eaf4ff,#f5faff)"
                    : "#fbfdff",
                boxShadow:
                  config.diTimKhoBau ||
                  config.examType === "treasure-map" ||
                  config.loaiKiemTra === "treasure-map"
                    ? "0 4px 14px rgba(25,118,210,.10)"
                    : "none",
                transition: "all .2s ease",
                "&:hover": {
                  borderColor: "#90bff0",
                  background: "#f1f7ff",
                },
              }}
            >
              <FormControlLabel
                value="diTimKhoBau"
                control={
                  <Radio
                    size="small"
                    sx={{
                      color: "#1976d2",
                      "&.Mui-checked": { color: "#1976d2" },
                    }}
                  />
                }
                label={
                  <Stack direction="row" alignItems="center" spacing={1.2}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: "10px",
                        bgcolor: "#dceeff",
                        color: "#1976d2",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <ExploreIcon sx={{ fontSize: 21 }} />
                    </Box>

                    <Box>
                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: "#40566f",
                          lineHeight: 1.5,
                        }}
                      >
                        Đi tìm kho báu
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: "#40566f",
                          lineHeight: 1.5,
                          mt: 0.25,
                        }}
                      >
                        Hoạt động khám phá và chinh phục
                      </Typography>
                    </Box>
                  </Stack>
                }
                sx={{
                  m: 0,
                  width: "100%",
                  "& .MuiFormControlLabel-label": {
                    flex: 1,
                  },
                }}
              />
            </Box>

            {/* ĐẤU TRƯỜNG TRI THỨC */}
            <Box
              sx={{
                p: 1.35,
                borderRadius: "13px",
                border: "1px solid",
                borderColor:
                  config.dauTruongTriThuc ||
                  config.examType === "knowledge-arena" ||
                  config.loaiKiemTra === "knowledge-arena"
                    ? "#c5b4f5"
                    : "#e8e2f7",
                background:
                  config.dauTruongTriThuc ||
                  config.examType === "knowledge-arena" ||
                  config.loaiKiemTra === "knowledge-arena"
                    ? "linear-gradient(110deg,#f1edff,#faf8ff)"
                    : "#fdfcff",
                boxShadow:
                  config.dauTruongTriThuc ||
                  config.examType === "knowledge-arena" ||
                  config.loaiKiemTra === "knowledge-arena"
                    ? "0 4px 14px rgba(121,84,199,.10)"
                    : "none",
                transition: "all .2s ease",
                "&:hover": {
                  borderColor: "#c5b4f5",
                  background: "#f7f4ff",
                },
              }}
            >
              <FormControlLabel
                value="dauTruongTriThuc"
                control={
                  <Radio
                    size="small"
                    sx={{
                      color: "#7954c7",
                      "&.Mui-checked": { color: "#7954c7" },
                    }}
                  />
                }
                label="Đấu trường tri thức"
              />
            </Box>
          </RadioGroup>
        </Box>
      </Box>
    </Box>
  );
};

export default ConfigSettingsGrid;