import { createContext, useContext, useState, type ReactNode } from "react";
import type { ProfData, ProfQuery, StudentProfile } from "./types";
import { EMPTY_PROFILE } from "./types";

interface CompareData {
  prof1: ProfData;
  prof2: ProfData;
  course?: string;
}

interface CompareQuery {
  name1: string;
  uni1: string;
  name2: string;
  uni2: string;
  course?: string;
}

interface StoreContextValue {
  professorData: ProfData | null;
  professorQuery: ProfQuery | null;
  setProfessorResult: (data: ProfData, query: ProfQuery) => void;
  compareData: CompareData | null;
  compareQuery: CompareQuery | null;
  setCompareResult: (data: CompareData, query: CompareQuery) => void;
  studentProfile: StudentProfile;
  setStudentProfile: (p: StudentProfile) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [professorData, setProfessorData] = useState<ProfData | null>(null);
  const [professorQuery, setProfessorQuery] = useState<ProfQuery | null>(null);
  const [compareData, setCompareDataState] = useState<CompareData | null>(null);
  const [compareQuery, setCompareQueryState] = useState<CompareQuery | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(EMPTY_PROFILE);

  return (
    <StoreContext.Provider value={{
      professorData,
      professorQuery,
      setProfessorResult: (data, query) => { setProfessorData(data); setProfessorQuery(query); },
      compareData,
      compareQuery,
      setCompareResult: (data, query) => { setCompareDataState(data); setCompareQueryState(query); },
      studentProfile,
      setStudentProfile,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
