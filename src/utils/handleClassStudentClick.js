import { doc, getDoc } from "firebase/firestore";

export const createHandleClassStudentClick = ({
  config,
  setOpenSystemLocked,
  selectedClass,
  openExamGame,
  getMode,
  selectedWeek,
  setDoneMessage,
  setOpenDoneDialog,
  db,
  namHocKey,
  setDoneStudent,
  navigate,
  saveRecentStudent,
  setExpandedStudent,
  setStudentStatus,
}) => {
  const handleClassStudentClick = async (student) => {
    if (config?.khoaHeThong) {
      setOpenSystemLocked(true);
      return;
    }

    if (!selectedClass || !student.maDinhDanh) return;

    // Ưu tiên chuyển sang trang TracNghiem_Game.
    if (openExamGame(student)) return;

    try {
      const mode = getMode(config || {});

      const classKey = selectedClass.replace(/\./g, "_");

      const subjectKey =
        config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

      // ================= BÀI TẬP TUẦN =================
      if (mode === "baitaptuan") {
        if (!selectedWeek) {
          setDoneMessage("⚠️ Chưa chọn tuần.");
          setOpenDoneDialog(true);
          return;
        }

        const hsRef = doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          student.maDinhDanh
        );

        const hsSnap = await getDoc(hsRef);
        const data = hsSnap.exists() ? hsSnap.data() : {};

        const dgtxData = data?.[subjectKey]?.dgtx || {};
        const weekInfo = dgtxData[`tuan_${selectedWeek}`] || {};

        const daLamBai =
          weekInfo?.TN_diem !== undefined &&
          weekInfo?.TN_diem !== null;

        if (daLamBai) {
          setDoneStudent({
            hoVaTen: student.hoVaTen,
            diemTN: weekInfo?.TN_diem ?? weekInfo?.TN_status,
          });

          setOpenDoneDialog(true);
        } else {
          navigate("/tracnghiem", {
            state: {
              studentId: student.maDinhDanh,
              fullname: student.hoVaTen,
              lop: selectedClass,
              selectedWeek,
              mon: config?.mon || "Tin học",
            },
          });
        }

        saveRecentStudent(student);
        return;
      }

      // ================= KIỂM TRA ĐỊNH KỲ =================
      if (mode === "ktdk") {
        const hocKyMap = {
          "Giữa kỳ I": "GKI",
          "Cuối kỳ I": "CKI",
          "Giữa kỳ II": "GKII",
          "Cuối năm": "CN",
        };

        const hocKyCode = hocKyMap[config?.hocKy];

        if (!hocKyCode) {
          setDoneMessage("⚠️ Cấu hình học kỳ không hợp lệ.");
          setOpenDoneDialog(true);
          return;
        }

        const hsRef = doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          student.maDinhDanh
        );

        const hsSnap = await getDoc(hsRef);
        const data = hsSnap.exists() ? hsSnap.data() : {};

        const ktdkData =
          data?.[subjectKey]?.ktdk?.[hocKyCode] || {};

        const lyThuyet =
          ktdkData?.lyThuyet ?? ktdkData?.LyThuyet ?? null;

        if (lyThuyet != null) {
          setDoneStudent({
            hoVaTen: ktdkData?.hoVaTen ?? student.hoVaTen,
            diemTN: lyThuyet,
            nhanXet: ktdkData?.nhanXet || "",
          });

          setOpenDoneDialog(true);
        } else {
          navigate("/tracnghiem", {
            state: {
              studentId: student.maDinhDanh,
              fullname: student.hoVaTen,
              lop: selectedClass,
              selectedWeek,
              mon: config?.mon || "Tin học",
            },
          });
        }

        saveRecentStudent(student);
        return;
      }

      // ================= ÔN TẬP =================
      if (mode === "ontap") {
        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
            hocKy: config?.hocKy,
            namHoc: config?.namHoc,
            autoStart: true,
          },
        });

        saveRecentStudent(student);
        return;
      }

      // ================= ĐÁNH GIÁ TUẦN =================
      if (mode === "danhgiatuan") {
        if (!selectedWeek) {
          setDoneMessage("⚠️ Chưa chọn tuần.");
          setOpenDoneDialog(true);
          return;
        }

        const hsRef = doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          student.maDinhDanh
        );

        const hsSnap = await getDoc(hsRef);
        const data = hsSnap.exists() ? hsSnap.data() : {};

        const dgtxData = data?.[subjectKey]?.dgtx || {};
        const weekInfo = dgtxData[`tuan_${selectedWeek}`] || {};

        const currentStatus =
          weekInfo?.status ?? weekInfo?.TN_status ?? "";

        setExpandedStudent({
          ...student,
          status: currentStatus,
        });

        setStudentStatus((prev) => ({
          ...prev,
          [student.maDinhDanh]: currentStatus,
        }));

        saveRecentStudent(student);
        return;
      }

      // ================= FALLBACK =================
      navigate("/tracnghiem", {
        state: {
          studentId: student.maDinhDanh,
          fullname: student.hoVaTen,
          lop: selectedClass,
          selectedWeek,
          mon: config?.mon || "Tin học",
        },
      });

      saveRecentStudent(student);
    } catch (err) {
      console.error("❌ Lỗi khi click học sinh:", err);

      setDoneMessage("⚠️ Có lỗi khi kiểm tra trạng thái bài.");
      setOpenDoneDialog(true);
    }
  };

  return handleClassStudentClick;
};