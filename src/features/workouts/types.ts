export type Routine = {
  id: string;
  name: string;
  folderId: string | null;
  position: number;
};

export type RoutineGroup = {
  id: string | null;
  name: string;
  position: number;
  expanded: boolean;
  routines: Routine[];
};
