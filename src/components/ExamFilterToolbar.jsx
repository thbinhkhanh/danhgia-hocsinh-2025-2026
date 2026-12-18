import React from "react";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
} from "@mui/material";

const ExamFilterToolbar = ({
  isPhieuHoc,
  isKiemTraBaiCu,
  getSx,
  examType,
  setExamType,
  selectedClass,
  setSelectedClass,
  classes,
  lessonName,
  setLessonName,
  selectedSubject,
  setSelectedSubject,
  subjects,
  deTuan,
  setDeTuan,
  schoolYear,
  setSchoolYear,
  years,
  semester,
  setSemester,
  examLetter,
  setExamLetter,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 0,
        bgcolor: "transparent",
      }}
    >
      <Stack
        direction="row"
        spacing={1.2}
        sx={{
          width: "100%",
          alignItems: "center",

          flexWrap: "nowrap",        // 👈 không xuống dòng
          overflowX: "auto",         // 👈 cho cuộn ngang
          overflowY: "hidden",

          pb: 0.5,                   // tránh bị cắt scrollbar
          pt: 1,   // 👈 THÊM CÁI NÀY
          "&::-webkit-scrollbar": {
            height: 6,
          },
        }}
      >

        <FormControl
          size="small"
          sx={(isPhieuHoc || isKiemTraBaiCu) ? { flex: 1, minWidth: 160 } : getSx(150)}
          variant="outlined"
        >
          <InputLabel id="exam-type-label">Loại đề</InputLabel>
          <Select
            labelId="exam-type-label"
            id="exam-type"
            value={examType || "bt"}
            label="Loại đề"
            onChange={(e) => setExamType(e.target.value)}
          >
            <MenuItem value="kiemtrabaicu">Kiểm tra bài cũ</MenuItem>
            <MenuItem value="phieuhoc">Phiếu học tập</MenuItem>
            <MenuItem value="bt">Bài tập tuần</MenuItem>                                
            <MenuItem value="ktdk">KTĐK</MenuItem>
            <MenuItem value="ontap">Ôn tập</MenuItem>
            <MenuItem value="luyentap">Luyện tập tin học</MenuItem>
            <MenuItem value="knowledge-arena">Đấu trường kiến thức</MenuItem>
            <MenuItem value="treasure-map">Đi tìm kho báu</MenuItem>
          </Select>
        </FormControl>

        <FormControl
          size="small"
          sx={(isPhieuHoc || isKiemTraBaiCu) ? { flex: 1, minWidth: 80 } : getSx(120)}
          variant="outlined"
        >
          <InputLabel id="class-label">Lớp</InputLabel>
          <Select
            labelId="class-label"
            id="class-select"
            value={selectedClass || ""}
            label="Lớp"
            onChange={(e) => setSelectedClass(e.target.value)}
          >
            <MenuItem value="">Chọn</MenuItem>
            {classes.map((lop) => (
              <MenuItem key={lop} value={lop}>
                {lop}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {examType === "luyentap" ? (
          <TextField
            size="small"
            label="Tên bài học"
            value={lessonName || ""}
            sx={getSx(500)}
            InputProps={{ readOnly: true }}
          />
        ) : (
          <>
            <FormControl
              size="small"
              sx={(isPhieuHoc || isKiemTraBaiCu) ? { flex: 1, minWidth: 120 } : getSx(500)}
              variant="outlined"
            >
              <InputLabel id="subject-label">Môn học</InputLabel>
              <Select
                labelId="subject-label"
                id="subject-select"
                value={selectedSubject || ""}
                label="Môn học"
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                {subjects?.map((mon) => (
                  <MenuItem key={mon} value={mon}>
                    {mon}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {(examType === "phieuhoc" || isKiemTraBaiCu) && (
              <TextField
                size="small"
                label="Tên bài học"
                value={lessonName || ""}
                onChange={(e) => setLessonName(e.target.value)}
                sx={{
                  flex: 1,
                  minWidth: 400,
                }}
              />
            )}
          </>
        )}

        {(
          examType === "bt" ||
          examType === "phieuhoc" ||
          isKiemTraBaiCu ||
          examType === "knowledge-arena" ||
          examType === "treasure-map"
        ) && (
          <FormControl
            size="small"
            sx={
              (isPhieuHoc || isKiemTraBaiCu)
                ? { flex: 1, minWidth: 100 }
                : getSx(120)
            }
            variant="outlined"
          >
            <InputLabel id="week-label">Tuần</InputLabel>
            <Select
              labelId="week-label"
              id="week-select"
              value={deTuan || ""}
              label="Tuần"
              onChange={(e) => {
                const value = Number(e.target.value);

                setDeTuan(value);
                localStorage.setItem("deTuan", value);
              }}
            >
              <MenuItem value="">Chọn tuần</MenuItem>

              {Array.from({ length: 35 }, (_, i) => i + 1).map((t) => (
                <MenuItem key={t} value={t}>
                  Tuần {t}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
        
        {(examType === "ktdk" || examType === "ontap") && (
          <>
            {/* ================= NĂM HỌC ================= */}
            <FormControl size="small" sx={getSx(120)} variant="outlined">
              <InputLabel id="year-label">Năm học</InputLabel>
              <Select
                labelId="year-label"
                id="year-select"
                value={schoolYear || ""}
                label="Năm học"
                onChange={(e) => setSchoolYear(e.target.value)}
              >
                {years.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* ================= HỌC KỲ ================= */}
            <FormControl size="small" sx={getSx(120)} variant="outlined">
              <InputLabel id="semester-label">Học kỳ</InputLabel>
              <Select
                labelId="semester-label"
                id="semester-select"
                value={semester || ""}
                label="Học kỳ"
                onChange={(e) => setSemester(e.target.value)}
              >
                <MenuItem value="Giữa kỳ I">Giữa kỳ I</MenuItem>
                <MenuItem value="Cuối kỳ I">Cuối kỳ I</MenuItem>
                <MenuItem value="Giữa kỳ II">Giữa kỳ II</MenuItem>
                <MenuItem value="Cả năm">Cuối năm</MenuItem>
              </Select>
            </FormControl>

            {/* ================= ĐỀ A/B/C/D - CHỈ KTĐK ================= */}
            {examType === "ktdk" && (
              <FormControl size="small" sx={getSx(120)} variant="outlined">
                <InputLabel id="letter-label">Đề</InputLabel>
                <Select
                  labelId="letter-label"
                  value={examLetter || ""}
                  label="Đề"
                  onChange={(e) => setExamLetter(e.target.value)}
                >
                  {["A", "B", "C", "D"].map((d) => (
                    <MenuItem key={d} value={d}>
                      {d}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </>
        )}
      </Stack>
    </Paper>
  );
};

export default ExamFilterToolbar;