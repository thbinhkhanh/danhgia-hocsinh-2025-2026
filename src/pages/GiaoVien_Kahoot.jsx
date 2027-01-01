
import React, { useState, useEffect, useContext, useRef } from "react";

import {
  Box,
  Typography,
  MenuItem,
  Select,
  Grid,
  Paper,
  FormControl,
  InputLabel,
  IconButton,
  Stack,
  Chip,
  Switch,
  FormControlLabel,
} from "@mui/material";

import { useNavigate } from "react-router-dom";
import CloseIcon from "@mui/icons-material/Close";

import { db } from "../firebase";
import { StudentContext } from "../context/StudentContext";
import { ConfigContext } from "../context/ConfigContext";
import { useSelectedClass } from "../context/SelectedClassContext";

import {
  doc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteField,
  onSnapshot,
} from "firebase/firestore";

import Draggable from "react-draggable";
import { useTheme, useMediaQuery } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";

import DanhGiaGVDialog from "../dialog/DanhGiaGVDialog";
import StatusResultDialogGV from "../dialog/StatusResultDialogGV";
import ConfirmDeleteCoreDialog from "../dialog/ConfirmDeleteCoreDialog";

import GiaoVien_Kahoot_Rank from "./GiaoVien_Kahoot_Rank";
import GiaoVien_Kahoot_ShowFull from "./GiaoVien_Kahoot_ShowFull";
import ThongKe_XepHang from "./ThongKe_XepHang";


export default function GiaoVien_Kahoot() {
  const navigate = useNavigate();

  const { studentData, setStudentData } = useContext(StudentContext);
  const { config, setConfig } = useContext(ConfigContext);
  
  const {
    classes,
    selectedClass: contextSelectedClass,
  } = useSelectedClass();

  const namHocKey =
    (config?.namHoc || "2026-2027").replace(/-/g, "_");

  // ================= STATE =================

  const [students, setStudents] = useState([]);
  const [studentStatus, setStudentStatus] = useState({});
  const [studentScores, setStudentScores] = useState({});

  const [expandedStudent, setExpandedStudent] = useState(null);
  const [selectedForDanhGia, setSelectedForDanhGia] = useState(null);

  const [studentForDanhGia, setStudentForDanhGia] = useState(null);
  const [studentForTracNghiem, setStudentForTracNghiem] = useState(null);

  const [saving, setSaving] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmData, setConfirmData] = useState(null);

  const dialogNodeRef = useRef(null);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [recentStudents, setRecentStudents] = useState([]);
  const [showRanking, setShowRanking] = useState(true);

  const [selectedLop, setSelectedLop] = useState(
    contextSelectedClass || ""
  );

  const [selectedMon, setSelectedMon] = useState(
    config?.mon || "Tin học"
  );

  const [selectedTuan, setSelectedTuan] = useState(
    config?.tuan || 1
  );

  // Đồng bộ khi hệ thống thay đổi môn trong ConfigContext
  useEffect(() => {
    setSelectedMon(config?.mon || "Tin học");
  }, [config?.mon]);

  // Đồng bộ khi hệ thống thay đổi tuần trong ConfigContext
  useEffect(() => {
    setSelectedTuan(config?.tuan || 1);
  }, [config?.tuan]);

  useEffect(() => {
    setSelectedLop(contextSelectedClass || "");
  }, [contextSelectedClass]);

  const [doneStudent, setDoneStudent] = useState(null);
  const [openDoneDialog, setOpenDoneDialog] = useState(false);
  const [openRandomDialog, setOpenRandomDialog] = useState(false);
  const [openTimerDialog, setOpenTimerDialog] = useState(false);

  const examType = config?.examType || config?.loaiKiemTra || "";

  // ================= PAPER COMPONENT =================

  function PaperComponent(props) {
    if (isMobile) return <Paper {...props} />;

    return (
      <Draggable
        nodeRef={dialogNodeRef}
        handle="#draggable-dialog-title"
        cancel={'[class*="MuiDialogContent-root"]'}
      >
        <Paper ref={dialogNodeRef} {...props} />
      </Draggable>
    );
  }

  // ================= CẬP NHẬT CONFIG =================

  const updateConfig = async (field, value) => {
    const newConfig = { ...config, [field]: value };

    setConfig(newConfig);

    try {
      await setDoc(
        doc(db, "CONFIG", "config"),
        { [field]: value },
        { merge: true }
      );
    } catch (err) {
      console.error(`❌ Lỗi cập nhật ${field}:`, err);
    }
  };

  // ================= HỌC SINH GẦN ĐÂY =================

  useEffect(() => {
    if (!config?.lop) return;

    const key = `recentGV_${config.lop}`;
    const stored = JSON.parse(localStorage.getItem(key) || "[]");

    setRecentStudents(stored);
  }, [config?.lop]);

  const saveRecentStudent = (student) => {
    if (!config?.lop) return;

    const key = `recentGV_${config.lop}`;

    setRecentStudents((prev) => {
      const updated = [
        student,
        ...prev.filter(
          (s) => s.maDinhDanh !== student.maDinhDanh
        ),
      ].slice(0, 10);

      localStorage.setItem(key, JSON.stringify(updated));

      return updated;
    });
  };

  // ================= LẤY DANH SÁCH HỌC SINH =================

  useEffect(() => {
    const selectedClass = selectedLop;

    if (!selectedClass) {
      setStudents([]);
      return;
    }

    const cached = studentData?.[selectedClass];

    if (cached?.length > 0) {
      setStudents(cached);
      return;
    }

    const fetchStudents = async () => {
      try {
        const classKey = selectedClass.replace(/\./g, "_");

        const snapshot = await getDocs(
          collection(
            db,
            `DATA_${namHocKey}`,
            classKey,
            "HOCSINH"
          )
        );

        const list = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();

            return {
              maDinhDanh: docSnap.id,
              hoVaTen: data.hoVaTen || "",
              ghiChu: data.ghiChu || "",
            };
          })
          .sort((a, b) =>
            a.hoVaTen
              .split(" ")
              .slice(-1)[0]
              .localeCompare(
                b.hoVaTen.split(" ").slice(-1)[0],
                "vi"
              )
          )
          .map((student, index) => ({
            ...student,
            stt: index + 1,
          }));

        setStudents(list);

        setStudentData((prev) => ({
          ...prev,
          [selectedClass]: list,
        }));
      } catch (err) {
        console.error("❌ Lỗi lấy học sinh:", err);
        setStudents([]);
      }
    };

    fetchStudents();
  }, [selectedLop, namHocKey]);

  // ================= MAP HỌC KỲ =================

  const mapHocKyToDocKey = (hocKy) => {
    const map = {
      "Giữa kỳ I": "GKI",
      "Cuối kỳ I": "CKI",
      "Giữa kỳ II": "GKII",
      "Cuối năm": "CN",
    };

    return map[hocKy] || null;
  };

  // ================= QUY ĐỔI ĐIỂM =================

  const convertPercentToScore = (percent) => {
    if (percent === undefined || percent === null) return "?";

    const raw = Number(percent) / 10;
    const decimal = raw % 1;

    if (decimal < 0.25) return Math.floor(raw);
    if (decimal < 0.75) return Math.floor(raw) + 0.5;

    return Math.ceil(raw);
  };

  // ================= LẮNG NGHE ĐIỂM VÀ TRẠNG THÁI =================

  
useEffect(() => {
  const mon = selectedMon;
  const tuan = selectedTuan;
  const hocKy = config?.hocKy;

  const lop = selectedLop;

  const currentExamType = examType;

  if (!lop || !mon || !currentExamType) {
    setStudentStatus({});
    setStudentScores({});
    return;
  }

  // Các dạng bài theo tuần
  if (
    [
      "phieuhoc",
      "kiemtrabaicu",
      "baitaptuan",
      "danhgiatuan",
      "khobau",
      "dautruong",
    ].includes(currentExamType) &&
    !tuan
  ) {
    setStudentStatus({});
    setStudentScores({});
    return;
  }

  // Các dạng bài theo học kỳ
  if (
    ["ktdk", "ontap"].includes(currentExamType) &&
    !hocKy
  ) {
    setStudentStatus({});
    setStudentScores({});
    return;
  }

  const classKey = lop.replace(/\./g, "_");

  const subjectKey =
    mon === "Công nghệ" ? "CongNghe" : "TinHoc";

  const hocKyCode = mapHocKyToDocKey(hocKy);

  if (
    ["ktdk", "ontap"].includes(currentExamType) &&
    !hocKyCode
  ) {
    setStudentStatus({});
    setStudentScores({});
    return;
  }

  const classRef = collection(
    db,
    `DATA_${namHocKey}`,
    classKey,
    "HOCSINH"
  );

  // Quy đổi điểm giống TongHopKQ.jsx
  const toScale10 = (val) => {
    if (val === "" || val === null || val === undefined) {
      return null;
    }

    const num = Number(val);

    if (!Number.isFinite(num)) {
      return null;
    }

    const score = num > 10 ? num / 10 : num;

    return Math.round(score * 2) / 2;
  };

  const unsubscribe = onSnapshot(
    classRef,
    (snapshot) => {
      const updatedStatus = {};
      const scores = {};

      snapshot.forEach((docSnap) => {
        const studentId = docSnap.id;
        const studentInfo = docSnap.data();

        let status = "";
        let diem = null;

        // 1. PHIẾU HỌC TẬP
        if (currentExamType === "phieuhoc") {
          const data =
            studentInfo?.[subjectKey]?.phieuhoc?.[`tuan_${tuan}`] || {};

          diem = toScale10(data.diem ?? data.TN_diem);

          scores[studentId] = {
            TN_diem: diem,
            diem,
            TN_status: data.TN_status || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayLam || "",
          };

          status = data.TN_status || "";
        }

        // 2. BÀI TẬP TUẦN
        else if (currentExamType === "baitaptuan") {
          const data =
            studentInfo?.[subjectKey]?.dgtx?.[`tuan_${tuan}`] || {};

          diem = toScale10(data.TN_diem ?? data.diem);

          scores[studentId] = {
            TN_diem: diem,
            TN_status: data.TN_status || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayLam || "",
          };

          status = data.TN_status || "";
        }

        // 3. KIỂM TRA BÀI CŨ
        else if (currentExamType === "kiemtrabaicu") {
          const data =
            studentInfo?.[subjectKey]?.ktbc?.[`tuan_${tuan}`] || {};

          diem = toScale10(data.TN_diem ?? data.diem);

          scores[studentId] = {
            TN_diem: diem,
            TN_status: data.TN_status || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayLam || "",
          };

          status = data.TN_status || "";
        }

        // 4. KIỂM TRA ĐỊNH KỲ
        else if (currentExamType === "ktdk") {
          const data =
            studentInfo?.[subjectKey]?.ktdk?.[hocKyCode] || {};

          diem = data.lyThuyet ?? data.diem ?? null;

          scores[studentId] = {
            TN_diem: diem,
            lyThuyet: data.lyThuyet ?? null,
            lyThuyetPhanTram: data.lyThuyetPhanTram ?? null,
            nhanXet: data.nhanXet || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayKiemTra || "",
          };
        }

        // 5. ÔN TẬP
        // 5. ÔN TẬP
        else if (currentExamType === "ontap") {
          // Đọc đúng: TinHoc.ontap.CKI hoặc CongNghe.ontap.CKI
          const data =
            studentInfo?.[subjectKey]?.ontap?.[hocKyCode] || {};

          diem = data.lyThuyet ?? null;

          scores[studentId] = {
            TN_diem: diem,
            diem: diem,
            lyThuyet: data.lyThuyet ?? null,
            phanTram: data.phanTram ?? null,
            TN_status: data.TN_status || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayLam || "",
            soLanLam: data.soLanLam ?? 0,
          };

          status = data.TN_status || "";
        }

        // 6. ĐÁNH GIÁ TUẦN
        else if (currentExamType === "danhgiatuan") {
          const data =
            studentInfo?.[subjectKey]?.dgtx?.[`tuan_${tuan}`] || {};

          diem = toScale10(data.TN_diem ?? data.diem);

          status = data.status || "";

          scores[studentId] = {
            status: data.status || "",
            TN_diem: diem,
            thoiGianLamBai: data.thoiGianLamBai ?? null,
          };
        }

        // 7. ĐI TÌM KHO BÁU
        else if (currentExamType === "khobau") {
          const data =
            studentInfo?.[subjectKey]?.game?.[`tuan_${tuan}`] ||
            studentInfo?.[subjectKey]?.diTimKhoBau?.[`tuan_${tuan}`] ||
            studentInfo?.[subjectKey]?.khoBau?.[`tuan_${tuan}`] ||
            {};

          diem = toScale10(
            data.GAME_diem ?? data.diem ?? data.TN_diem
          );

          scores[studentId] = {
            TN_diem: diem,
            diem,
            TN_status: data.GAME_status || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayLam || "",
          };

          status = data.GAME_status || "";
        }

        // 8. ĐẤU TRƯỜNG TRI THỨC
        else if (currentExamType === "dautruong") {
          const data =
            studentInfo?.[subjectKey]?.dauTruong?.[`tuan_${tuan}`] ||
            studentInfo?.[subjectKey]?.dauTruongTriThuc?.[`tuan_${tuan}`] ||
            {};

          // Không quy đổi điểm Đấu trường
          diem = data.DT_diem ?? data.diem ?? data.TN_diem ?? null;

          scores[studentId] = {
            TN_diem: diem,
            DT_diem: diem,
            diem,
            TN_status: data.DT_status || "",
            thoiGianLamBai: data.thoiGianLamBai ?? null,
            ngayLam: data.ngayLam || "",
          };

          status = data.DT_status || "";
        }

        updatedStatus[studentId] = status;
      });

      setStudentStatus(updatedStatus);
      setStudentScores(scores);
    },
    (err) => {
      console.error(
        "❌ Lỗi lắng nghe kết quả học sinh:",
        err
      );
    }
  );

  return () => unsubscribe();
}, [
  selectedLop,
  selectedMon,
  selectedTuan,
  config?.hocKy,
  examType,
  namHocKey,
]);


  // ================= LƯU TRẠNG THÁI ĐÁNH GIÁ TUẦN =================

  const saveStudentStatus = async (studentId, status) => {
    const { lop, tuan, mon } = config || {};

    if (
      examType !== "danhgiatuan" ||
      !lop ||
      !tuan ||
      !mon
    ) {
      return;
    }

    try {
      const classKey = lop.replace(/\./g, "_");

      const subjectKey =
        mon === "Công nghệ" ? "CongNghe" : "TinHoc";

      const hsRef = doc(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH",
        studentId
      );

      const field =
        `${subjectKey}.dgtx.tuan_${tuan}.status`;

      await updateDoc(hsRef, {
        [field]: status,
      });
    } catch (err) {
      console.error(
        "❌ Lỗi khi lưu trạng thái học sinh vào DATA:",
        err
      );
    }
  };

  // ================= THAY ĐỔI TRẠNG THÁI =================

  const handleStatusChange = (maDinhDanh, status) => {
    if (
      examType !== "danhgiatuan" ||
      !config?.lop ||
      !config?.tuan
    ) {
      return;
    }

    setStudentStatus((prev) => {
      const newStatus =
        prev[maDinhDanh] === status ? "" : status;

      const updated = {
        ...prev,
        [maDinhDanh]: newStatus,
      };

      saveStudentStatus(maDinhDanh, newStatus);

      return updated;
    });
  };

  // ================= HANDLER ĐỔI LỚP / TUẦN / MÔN =================

  const handleClassChange = (e) => {
    setSelectedLop(e.target.value);
  };

  const handleWeekChange = (e) => {
    setSelectedTuan(Number(e.target.value));
  };

  const handleMonChange = (e) => {
    setSelectedMon(
      e.target.value === "congnghe"
        ? "Công nghệ"
        : "Tin học"
    );
  };

  // ================= CHIA CỘT =================

  const getColumns = () => {
    const cols = [[], [], [], [], []];

    students.forEach((student, index) => {
      cols[Math.floor(index / 7) % 5].push(student);
    });

    return cols;
  };

  const columns = getColumns();

  // ================= XẾP HẠNG =================

  const rankingStudents = [...students]
    .map((student) => ({
      ...student,
      score:
        studentScores[student.maDinhDanh]?.TN_diem ?? null,
    }))
    .filter(
      (student) =>
        student.score !== null &&
        Number.isFinite(Number(student.score))
    )
    .sort((a, b) => {
      const scoreA = Number(a.score);
      const scoreB = Number(b.score);

      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }

      return a.hoVaTen.localeCompare(b.hoVaTen, "vi");
    });

  const parseTime = (value) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return Infinity;
    }

    const str = String(value);

    if (str.includes(":")) {
      const [minutes, seconds] = str.split(":").map(Number);
      return minutes * 60 + seconds;
    }

    const number = Number(str);

    return Number.isFinite(number) ? number : Infinity;
  };

  const rankedStudents = [...students]
    .map((student) => ({
      ...student,
      score:
        studentScores[student.maDinhDanh]?.TN_diem ?? null,
      thoiGianLamBai:
        studentScores[student.maDinhDanh]?.thoiGianLamBai ?? null,
    }))
    .filter(
      (student) =>
        student.score !== null &&
        student.score !== undefined &&
        Number.isFinite(Number(student.score))
    )
    .sort((a, b) => {
      const scoreA = Number(a.score);
      const scoreB = Number(b.score);

      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }

      return (
        parseTime(a.thoiGianLamBai) -
        parseTime(b.thoiGianLamBai)
      );
    })
    .map((student, index) => ({
      ...student,
      rank: index + 1,
    }));

  // ================= BẢNG MÀU =================

  const statusColors = {
    "Hoàn thành tốt": {
      bg: "#1976d2",
      text: "#ffffff",
    },
    "Hoàn thành": {
      bg: "#9C27B0",
      text: "#ffffff",
    },
    "Chưa hoàn thành": {
      bg: "#FF9800",
      text: "#ffffff",
    },
    "": {
      bg: "#ffffff",
      text: "#000000",
    },
  };

  // ================= XÓA KẾT QUẢ MỘT HỌC SINH =================

  const deleteStudentScore = async (studentId, hoVaTen) => {
    const { lop, tuan, mon, hocKy } = config || {};

    if (!lop || !mon) return;

    const classKey = lop.replace(/\./g, "_");

    const subjectKey =
      mon === "Công nghệ" ? "CongNghe" : "TinHoc";

    const studentRef = doc(
      db,
      `DATA_${namHocKey}`,
      classKey,
      "HOCSINH",
      studentId
    );

    try {
      // 1. PHIẾU HỌC TẬP
      if (examType === "phieuhoc") {
        if (!tuan) return;

        await updateDoc(studentRef, {
          [`${subjectKey}.pht.tuan_${tuan}`]: deleteField(),
        });
      }

      // 2. KIỂM TRA BÀI CŨ
      else if (examType === "kiemtrabaicu") {
        if (!tuan) return;

        await updateDoc(studentRef, {
          [`${subjectKey}.ktbc.tuan_${tuan}`]: deleteField(),
        });
      }

      // 3. BÀI TẬP TUẦN
      else if (examType === "baitaptuan") {
        if (!tuan) return;

        await updateDoc(studentRef, {
          [`${subjectKey}.dgtx.tuan_${tuan}.TN_diem`]: null,
          [`${subjectKey}.dgtx.tuan_${tuan}.TN_status`]: "",
          [`${subjectKey}.dgtx.tuan_${tuan}.thoiGianLamBai`]: null,
        });
      }

      // 4. ĐÁNH GIÁ TUẦN
      else if (examType === "danhgiatuan") {
        if (!tuan) return;

        await updateDoc(studentRef, {
          [`${subjectKey}.dgtx.tuan_${tuan}.status`]: "",
        });
      }

      // 5. ÔN TẬP
      else if (examType === "ontap") {
        const hocKyCode = mapHocKyToDocKey(hocKy);

        if (!hocKyCode) return;

        await updateDoc(studentRef, {
          [`${subjectKey}.ontap.${hocKyCode}`]: deleteField(),
        });
      }

      // 6. KIỂM TRA ĐỊNH KỲ
      else if (examType === "ktdk") {
        const hocKyCode = mapHocKyToDocKey(hocKy);

        if (!hocKyCode) return;

        await updateDoc(studentRef, {
          [`${subjectKey}.ktdk.${hocKyCode}.lyThuyet`]: null,
          [`${subjectKey}.ktdk.${hocKyCode}.lyThuyetPhanTram`]: null,
          [`${subjectKey}.ktdk.${hocKyCode}.ngayKiemTra`]: null,
          [`${subjectKey}.ktdk.${hocKyCode}.thoiGianLamBai`]: null,
        });
      }

      // 7. KHO BÁU
      else if (examType === "khobau") {
        console.warn(
          "Chưa cấu hình đường dẫn xóa kết quả kho báu."
        );
      }

      // 8. ĐẤU TRƯỜNG
      else if (examType === "dautruong") {
        console.warn(
          "Chưa cấu hình đường dẫn xóa kết quả đấu trường."
        );
      }
    } catch (err) {
      console.error("❌ Lỗi xóa dữ liệu trong DATA:", err);
    }
  };

  // ================= THÔNG BÁO XÓA =================

  const getDeleteMessage = (config, type, hoVaTen = "") => {
   const currentExamType =
    config?.examType ||
    config?.loaiKiemTra ||
    "";
    const { lop, tuan, hocKy } = config || {};

    const messages = {
      phieuhoc: `phiếu học tập tuần ${tuan}`,
      kiemtrabaicu: `kiểm tra bài cũ tuần ${tuan}`,
      baitaptuan: `bài tập tuần ${tuan}`,
      danhgiatuan: `đánh giá tuần ${tuan}`,
      ktdk: `kiểm tra định kỳ ${hocKy || ""}`,
      ontap: `ôn tập ${hocKy || ""}`,
      khobau: `tìm kho báu tuần ${tuan}`,
      dautruong: `đấu trường tri thức tuần ${tuan}`,
    };

    const content =
      messages[currentExamType] || "dữ liệu";

    if (type === "student") {
      return `Bạn có chắc muốn xóa kết quả ${content} của ${hoVaTen}?`;
    }

    return `Bạn có chắc muốn xóa ${content} của cả lớp ${lop}?`;
  };

  // ================= XÓA KẾT QUẢ CẢ LỚP =================

  const deleteClassScores = async (configToDelete) => {
    const {
      lop,
      tuan,
      mon,
      hocKy,
    } = configToDelete || {};

    const currentExamType =
      configToDelete?.examType ||
      configToDelete?.loaiKiemTra ||
      "";

    if (!lop || !mon || !currentExamType) return;

    // Các dạng bài theo tuần
    if (
      [
        "phieuhoc",
        "kiemtrabaicu",
        "baitaptuan",
        "danhgiatuan",
        "khobau",
        "dautruong",
      ].includes(currentExamType) &&
      !tuan
    ) {
      return;
    }

    // Các dạng bài theo học kỳ
    if (
      ["ktdk", "ontap"].includes(currentExamType) &&
      !hocKy
    ) {
      return;
    }

    const classKey = lop.replace(/\./g, "_");

    const subjectKey =
      mon === "Công nghệ" ? "CongNghe" : "TinHoc";

    try {
      const hsRef = collection(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH"
      );

      const snapshot = await getDocs(hsRef);

      const deletePromises = snapshot.docs.map(
        async (docSnap) => {
          const studentData = docSnap.data();
          const updates = {};

          // 1. PHIẾU HỌC TẬP
          if (currentExamType === "phieuhoc") {
            updates[
              `${subjectKey}.pht.tuan_${tuan}`
            ] = deleteField();
          }

          // 2. KIỂM TRA BÀI CŨ
          else if (currentExamType === "kiemtrabaicu") {
            updates[
              `${subjectKey}.ktbc.tuan_${tuan}`
            ] = deleteField();
          }

          // 3. BÀI TẬP TUẦN
          else if (currentExamType === "baitaptuan") {
            const data =
              studentData?.[subjectKey]?.dgtx?.[`tuan_${tuan}`];

            if (data) {
              updates[
                `${subjectKey}.dgtx.tuan_${tuan}.TN_diem`
              ] = null;

              updates[
                `${subjectKey}.dgtx.tuan_${tuan}.TN_status`
              ] = "";

              updates[
                `${subjectKey}.dgtx.tuan_${tuan}.thoiGianLamBai`
              ] = null;
            }
          }

          // 4. ĐÁNH GIÁ TUẦN
          else if (currentExamType === "danhgiatuan") {
            const data =
              studentData?.[subjectKey]?.dgtx?.[`tuan_${tuan}`];

            if (data) {
              updates[
                `${subjectKey}.dgtx.tuan_${tuan}.status`
              ] = "";
            }
          }

          // 5. ÔN TẬP
          else if (currentExamType === "ontap") {
            const hocKyCode = mapHocKyToDocKey(hocKy);

            if (!hocKyCode) return;

            const data =
              studentData?.[subjectKey]?.ontap?.[hocKyCode];

            if (data !== undefined) {
              updates[
                `${subjectKey}.ontap.${hocKyCode}`
              ] = deleteField();
            }
          }

          // 6. KIỂM TRA ĐỊNH KỲ
          else if (currentExamType === "ktdk") {
            const hocKyCode = mapHocKyToDocKey(hocKy);

            if (!hocKyCode) return;

            const data =
              studentData?.[subjectKey]?.ktdk?.[hocKyCode];

            if (data) {
              updates[
                `${subjectKey}.ktdk.${hocKyCode}.lyThuyet`
              ] = null;

              updates[
                `${subjectKey}.ktdk.${hocKyCode}.lyThuyetPhanTram`
              ] = null;

              updates[
                `${subjectKey}.ktdk.${hocKyCode}.ngayKiemTra`
              ] = null;

              updates[
                `${subjectKey}.ktdk.${hocKyCode}.thoiGianLamBai`
              ] = null;
            }
          }

          // 7. KHO BÁU
          else if (currentExamType === "khobau") {
            // Chưa xác định đường dẫn kết quả Firestore.
          }

          // 8. ĐẤU TRƯỜNG
          else if (currentExamType === "dautruong") {
            // Chưa xác định đường dẫn kết quả Firestore.
          }

          if (Object.keys(updates).length > 0) {
            await updateDoc(docSnap.ref, updates);
          }
        }
      );

      await Promise.all(deletePromises);

    } catch (err) {
      console.error("❌ Lỗi xóa dữ liệu cả lớp:", err);
    }
  };

  // ================= RESET KHI ĐỔI DẠNG BÀI =================

  useEffect(() => {
    setStudentForDanhGia(null);
    setStudentForTracNghiem(null);

    setStudentStatus({});
    setStudentScores({});
  }, [config?.examType]);

  // ================= DIALOG XÓA =================

  const openDeleteStudentDialog = (studentId, hoVaTen) => {
    setConfirmData({
      type: "student",
      studentId,
      hoVaTen,
      config: { ...config },
    });

    setConfirmOpen(true);
  };

  const openDeleteClassDialog = (configToDelete) => {
    setConfirmData({
      type: "class",
      config: { ...configToDelete },
    });

    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!confirmData) return;

    setConfirmOpen(false);

    if (confirmData.type === "student") {
      await deleteStudentScore(
        confirmData.studentId,
        confirmData.hoVaTen
      );
    }

    if (confirmData.type === "class") {
      await deleteClassScores(confirmData.config);
    }

    setConfirmData(null);
  };

  const handleCloseConfirm = () => {
    setConfirmOpen(false);
    setConfirmData(null);
  };

  // ================= ĐỒNG BỘ HỌC SINH GẦN ĐÂY =================

  useEffect(() => {
    const sync = () => {
      if (!config?.lop) return;

      const key = `recentGV_${config.lop}`;
      const stored = JSON.parse(localStorage.getItem(key) || "[]");

      setRecentStudents(stored);
    };

    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("storage", sync);
    };
  }, [config?.lop]);


  // Ưu tiên loaiKiemTra vì đây là trường được QuanTri lưu

  const getMode = () => {
    switch (examType) {
      case "phieuhoc":
        return "phieuhoc";

      case "kiemtrabaicu":
        return "kiemtrabaicu";

      case "baitaptuan":
        return "baitaptuan";

      case "danhgiatuan":
        return "danhgiatuan";

      case "ontap":
        return "ontap";

      case "ktdk":
        return "ktdk";

      case "khobau":
        return "khobau";

      case "dautruong":
        return "dautruong";

      default:
        return "";
    }
  };

  const mode = getMode();

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        //background: "linear-gradient(to bottom, #e3f2fd, #bbdefb)",
        pt: -2,
        px: 3,
      }}
    >
      <Paper
        elevation={6}
        sx={{
          p: 4,
          borderRadius: 3,
          width: "100%",
          maxWidth: 1420,
          bgcolor: "white",
          position: "relative", // cần để đặt icon tuyệt đối
          minHeight: 650,
        }}
      >
        {/*<IconButton
          onClick={() => window.close()}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: "#64748b",
            backgroundColor: "#f1f5f9",
            "&:hover": {
              backgroundColor: "#e2e8f0",
              color: "#ef4444",
            },
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            zIndex: 10,
          }}
        >
          <CloseIcon />
        </IconButton>*/}

        {/* Icon Xóa ở góc trên/trái */}
        <IconButton
          size="small"
          color="error"
          onClick={() => openDeleteClassDialog(config, getMode(config))}
          sx={{
            position: "absolute",
            top: 8,
            left: 8,
            bgcolor: "rgba(255,255,255,0.8)",
            "&:hover": { bgcolor: "rgba(255,0,0,0.1)" },
          }}
        >
          <DeleteIcon />
        </IconButton>

        <Box sx={{ textAlign: "center", mb: 1 }}>
          <Typography
            variant="h5"
            fontWeight="bold"
            sx={{ color: "#1976d2", pb: 1 }}
          >
            {mode === "phieuhoc"
              ? `PHIẾU HỌC TẬP - TUẦN ${config?.tuan || ""}`

              : mode === "kiemtrabaicu"
              ? `KIỂM TRA BÀI CŨ - TUẦN ${config?.tuan || ""}`

              : mode === "baitaptuan"
              ? `BÀI TẬP TUẦN ${config?.tuan || ""}`

              : mode === "danhgiatuan"
              ? `TỰ ĐÁNH GIÁ - TUẦN ${config?.tuan || ""}`

              : mode === "ontap"
              ? `ÔN TẬP - ${(config?.hocKy || "").toUpperCase()}`

              : mode === "ktdk"
              ? `KẾT QUẢ KTĐK - ${(config?.hocKy || "").toUpperCase()}`

              : mode === "khobau"
              ? `ĐI TÌM KHO BÁU - TUẦN ${config?.tuan || ""}`

              : mode === "dautruong"
              ? `ĐẤU TRƯỜNG TRI THỨC - TUẦN ${config?.tuan || ""}`

              : "KẾT QUẢ"}
          </Typography>
        </Box>

        {/* Bộ chọn Lớp / Môn / Tuần */}
        <Box
          sx={{
            display: "flex",
            justifyContent: {
              xs: "flex-start",
              sm: "center",
            },
            alignItems: "center",
            gap: 1.5,
            mb: 4,
            width: "100%",
            overflowX: "auto",
            overflowY: "hidden",
            px: 1,
            pt: 1,
            pb: 0.5,
            boxSizing: "border-box",
            "&::-webkit-scrollbar": {
              display: "none",
            },
            scrollbarWidth: "none",
          }}
        >
          <FormControl
            size="small"
            sx={{
              minWidth: 80,
              flexShrink: 0,
            }}
          >
            <InputLabel>Lớp</InputLabel>
            <Select
              value={selectedLop}
              onChange={handleClassChange}
              label="Lớp"
            >
              {classes.map((cls) => (
                <MenuItem key={cls} value={cls}>
                  {cls}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl
            size="small"
            sx={{
              minWidth: 120,
              bgcolor: "white",
              flexShrink: 0,
            }}
          >
            <InputLabel id="mon-label">Môn</InputLabel>
            <Select
              labelId="mon-label"
              value={selectedMon === "Công nghệ" ? "congnghe" : "tinhoc"}
              onChange={handleMonChange}
              label="Môn"
            >
              <MenuItem value="tinhoc">Tin học</MenuItem>
              <MenuItem value="congnghe">Công nghệ</MenuItem>
            </Select>
          </FormControl>

          {mode !== "ktdk" && mode !== "ontap" && (
            <FormControl
              size="small"
              sx={{
                minWidth: 120,
                flexShrink: 0,
              }}
            >
              <InputLabel>Tuần</InputLabel>
              <Select
                value={selectedTuan}
                onChange={handleWeekChange}
                label="Tuần"
              >
                {[...Array(35)].map((_, i) => (
                  <MenuItem key={i + 1} value={i + 1}>
                    Tuần {i + 1}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControlLabel
            sx={{
              ml: 0,
              mr: 0,
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
            control={
              <Switch
                checked={showRanking}
                onChange={(e) => setShowRanking(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#2563eb",
                }}
              >
                {showRanking
                  ? mode === "danhgiatuan"
                    ? "Thống kê"
                    : "Xếp hạng"
                  : "Danh sách"}
              </Typography>
            }
          />
        </Box>

        {/* ================= TOÀN BỘ DANH SÁCH HỌC SINH ================= */}
        {!showRanking && (
          <GiaoVien_Kahoot_ShowFull
            students={students}
            config={config}
            studentScores={studentScores}
            studentStatus={studentStatus}
            getMode={getMode}
            saveRecentStudent={saveRecentStudent}
            setStudentForTracNghiem={setStudentForTracNghiem}
            setStudentForDanhGia={setStudentForDanhGia}
            convertPercentToScore={convertPercentToScore}
          />
        )}

        {/* ================= BẢNG XẾP HẠNG ================= */}
        {showRanking && (
          <>
            {/* PHẦN BẢNG XẾP HẠNG HIỆN TẠI CỦA BẠN */}
            <Box sx={{ width: "100%" }}>
              {/* Đặt code bảng xếp hạng hiện tại ở đây */}
            </Box>
          </>
        )}

        {/* ================= DIALOG KẾT QUẢ ================= */}
        {/*<StatusResultDialogGV
          studentForTracNghiem={
            doneStudent
              ? {
                  maDinhDanh: doneStudent.maDinhDanh,
                  hoVaTen: doneStudent.hoVaTen,
                }
              : null
          }
          setStudentForTracNghiem={setDoneStudent}
          studentScores={studentScores}
          config={config}
          convertPercentToScore={convertPercentToScore}
          deleteStudentScore={deleteStudentScore}
        />*/}

        {showRanking && (
          <Box
            sx={{
              width: "100%",
              mt: 4,
              mb: 2,

              display: "grid",

              gridTemplateColumns: {
                xs: "1fr",
                md:
                  mode === "danhgiatuan"
                    ? "1fr 1.3fr 1fr"
                    : "minmax(0, 1fr) 700px minmax(260px, 360px)",
              },

              columnGap: {
                xs: 2,
                md: 3,
              },

              alignItems: "start",
            }}
          >

            {/* ================= VÙNG CÂN BẰNG TRÁI ================= */}
            <Box
              sx={{
                display: {
                  xs: "none",
                  md: "block",
                },
              }}
            />

            {/* ================= BẢNG XẾP HẠNG ================= */}
            <GiaoVien_Kahoot_Rank
              config={config}
              examType={examType}
              students={students}
              studentStatus={studentStatus}
              rankedStudents={rankedStudents}
              saveRecentStudent={saveRecentStudent}
              setStudentForDanhGia={setStudentForDanhGia}
              setStudentForTracNghiem={setStudentForTracNghiem}
            />

            {/* ================= CỘT PHẢI - THỐNG KÊ ================= */}
            <Box
              sx={{
                width: "100%",
                maxWidth: 360,
                mx: "auto",
                pr: 0,
                mt: 8.5,
              }}
            >
              {/* ================= THỐNG KÊ KẾT QUẢ ================= */}
              <ThongKe_XepHang
                config={config}
                students={students}
                studentStatus={studentStatus}
                studentScores={studentScores}
              />
            </Box>
          </Box>
        )}

      </Paper>

      {/* Dialog đánh giá */}
      <DanhGiaGVDialog
        studentForDanhGia={studentForDanhGia}
        setStudentForDanhGia={setStudentForDanhGia}
        studentStatus={studentStatus}
        handleStatusChange={handleStatusChange}
        PaperComponent={PaperComponent}
      />
      
      {/* Dialog điểm trắc nghiệm */}
      <StatusResultDialogGV
        studentForTracNghiem={studentForTracNghiem}
        setStudentForTracNghiem={setStudentForTracNghiem}
        studentScores={studentScores}
        config={config}
        convertPercentToScore={convertPercentToScore}
        deleteStudentScore={deleteStudentScore}
        onDeleteRequest={openDeleteStudentDialog}
      />

      <ConfirmDeleteCoreDialog
        open={confirmOpen}
        onClose={handleCloseConfirm}
        onConfirm={handleConfirmDelete}
        message={
          confirmData
            ? getDeleteMessage(
                confirmData.config,
                confirmData.type,
                confirmData.hoVaTen
              )
            : ""
        }
      />
    </Box>
  );
}
