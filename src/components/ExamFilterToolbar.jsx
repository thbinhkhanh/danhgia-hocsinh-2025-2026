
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
  // ================= EXAM TYPE =================
  const isPhieuHocType = examType === "phieuhoc";
  const isKiemTraBaiCuType = examType === "kiemtrabaicu";
  const isBaiTapTuan = examType === "baitaptuan";
  const isLuyenTap = examType === "luyentap";
  const isKTDK = examType === "ktdk";
  const isOnTap = examType === "ontap";
  const isKhoBau = examType === "khobau";
  const isDauTruong = examType === "dautruong";

  const showLessonName =
    isPhieuHocType || isKiemTraBaiCuType;

  const showWeek =
    isBaiTapTuan ||
    isPhieuHocType ||
    isKiemTraBaiCuType ||
    isKhoBau ||
    isDauTruong;

  const showYearSemester = isKTDK || isOnTap;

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
          flexWrap: "nowrap",
          overflowX: "auto",
          overflowY: "hidden",
          pb: 0.5,
          pt: 1,
          "&::-webkit-scrollbar": {
            height: 6,
          },
        }}
      >
        {/* ================= LOẠI ĐỀ ================= */}
        <FormControl
          size="small"
          sx={
            (isPhieuHocType || isKiemTraBaiCuType)
              ? { flex: 1, minWidth: 160 }
              : getSx(150)
          }
          variant="outlined"
        >
          <InputLabel id="exam-type-label">
            Loại đề
          </InputLabel>

          <Select
            labelId="exam-type-label"
            id="exam-type"
            value={examType || "baitaptuan"}
            label="Loại đề"
            onChange={(e) => {
              const value = e.target.value;
              setExamType(value);
              localStorage.setItem("teacherExamType", value);
            }}
          >
            <MenuItem value="kiemtrabaicu">
              Kiểm tra bài cũ
            </MenuItem>

            <MenuItem value="phieuhoc">
              Phiếu học tập
            </MenuItem>

            <MenuItem value="baitaptuan">
              Bài tập tuần
            </MenuItem>

            <MenuItem value="ktdk">
              KTĐK
            </MenuItem>

            <MenuItem value="ontap">
              Ôn tập
            </MenuItem>

            <MenuItem value="luyentap">
              Luyện tập tin học
            </MenuItem>

            <MenuItem value="dautruong">
              Đấu trường tri thức
            </MenuItem>

            <MenuItem value="khobau">
              Đi tìm kho báu
            </MenuItem>

          </Select>
        </FormControl>

        {/* ================= LỚP ================= */}
        <FormControl
          size="small"
          sx={
            (isPhieuHocType || isKiemTraBaiCuType)
              ? { flex: 1, minWidth: 80 }
              : getSx(120)
          }
          variant="outlined"
        >
          <InputLabel id="class-label">
            Lớp
          </InputLabel>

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

        {/* ================= TÊN BÀI / MÔN HỌC ================= */}
        {isLuyenTap ? (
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
              sx={
                (isPhieuHocType || isKiemTraBaiCuType)
                  ? { flex: 1, minWidth: 120 }
                  : getSx(500)
              }
              variant="outlined"
            >
              <InputLabel id="subject-label">
                Môn học
              </InputLabel>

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

            {showLessonName && (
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

        {/* ================= TUẦN ================= */}
        {showWeek && (
          <FormControl
            size="small"
            sx={
              (isPhieuHocType || isKiemTraBaiCuType)
                ? { flex: 1, minWidth: 100 }
                : getSx(120)
            }
            variant="outlined"
          >
            <InputLabel id="week-label">
              Tuần
            </InputLabel>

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

              {Array.from(
                { length: 35 },
                (_, i) => i + 1
              ).map((t) => (
                <MenuItem key={t} value={t}>
                  Tuần {t}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        {/* ================= NĂM HỌC + HỌC KỲ ================= */}
        {showYearSemester && (
          <>
            <FormControl
              size="small"
              sx={getSx(120)}
              variant="outlined"
            >
              <InputLabel id="year-label">
                Năm học
              </InputLabel>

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

            <FormControl
              size="small"
              sx={getSx(120)}
              variant="outlined"
            >
              <InputLabel id="semester-label">
                Học kỳ
              </InputLabel>

              <Select
                labelId="semester-label"
                id="semester-select"
                value={semester || ""}
                label="Học kỳ"
                onChange={(e) => setSemester(e.target.value)}
              >
                <MenuItem value="Giữa kỳ I">
                  Giữa kỳ I
                </MenuItem>

                <MenuItem value="Cuối kỳ I">
                  Cuối kỳ I
                </MenuItem>

                <MenuItem value="Giữa kỳ II">
                  Giữa kỳ II
                </MenuItem>

                <MenuItem value="Cuối năm">
                  Cuối năm
                </MenuItem>
              </Select>
            </FormControl>

            {/* ================= ĐỀ A/B/C/D - CHỈ KTĐK ================= */}
            {isKTDK && (
              <FormControl
                size="small"
                sx={getSx(120)}
                variant="outlined"
              >
                <InputLabel id="letter-label">
                  Đề
                </InputLabel>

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
