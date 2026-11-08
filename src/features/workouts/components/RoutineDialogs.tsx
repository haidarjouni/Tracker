import { router } from 'expo-router';
import type { Dispatch, SetStateAction } from 'react';
import { Alert } from 'react-native';

import { useSaveNotice } from '@/components/ui/SaveNotice';
import { ChoiceModal } from '@/features/exercises/components/ChoiceModal';
import type { Routine, RoutineGroup } from '../types';
import type { useRoutines } from '../useRoutines';
import { NameDialog } from './NameDialog';
import { RoutineMenu } from './RoutineMenu';

export type RoutineOverlay =
  | { type: 'new-routine' | 'new-folder' }
  | { type: 'rename-routine' | 'routine-menu' | 'move'; routine: Routine }
  | { type: 'rename-folder' | 'folder-menu'; group: RoutineGroup }
  | null;

export function RoutineDialogs({
  overlay,
  setOverlay,
  data,
}: {
  overlay: RoutineOverlay;
  setOverlay: Dispatch<SetStateAction<RoutineOverlay>>;
  data: ReturnType<typeof useRoutines>;
}) {
  const { show } = useSaveNotice();
  if (!overlay) return null;
  const close = () =>
    setOverlay((current) => (current === overlay ? null : current));

  function confirmDelete(name: string, folderId?: string, routineId?: string) {
    Alert.alert(
      `Delete ${name}?`,
      folderId
        ? 'Its routines will move to My Routines. No routines will be deleted.'
        : 'This routine will be removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const action = folderId
              ? data.deleteFolder(folderId)
              : data.deleteRoutine(routineId!);
            void action
              .then(() =>
                show(folderId ? 'Folder deleted.' : 'Routine deleted.'),
              )
              .catch(() => {});
          },
        },
      ],
    );
  }

  if (overlay.type === 'new-routine')
    return (
      <NameDialog
        title="New Routine"
        label="Routine name"
        onClose={close}
        onSave={async (name) => {
          const id = await data.createRoutine(name);
          show('Routine created.');
          router.push({ pathname: '/routines/[id]', params: { id } });
        }}
      />
    );
  if (overlay.type === 'new-folder')
    return (
      <NameDialog
        title="New Folder"
        label="Folder name"
        onClose={close}
        onSave={async (name) => {
          await data.createFolder(name);
          show('Folder created.');
        }}
      />
    );
  if (overlay.type === 'rename-routine')
    return (
      <NameDialog
        title="Edit Routine"
        label="Routine name"
        initialName={overlay.routine.name}
        onClose={close}
        onSave={async (name) => {
          await data.renameRoutine(overlay.routine.id, name);
          show('Routine renamed.');
        }}
      />
    );
  if (overlay.type === 'rename-folder')
    return (
      <NameDialog
        title="Rename Folder"
        label="Folder name"
        initialName={overlay.group.name}
        onClose={close}
        onSave={async (name) => {
          await data.renameFolder(overlay.group.id!, name);
          show('Folder renamed.');
        }}
      />
    );
  if (overlay.type === 'routine-menu') {
    const routine = overlay.routine;
    return (
      <RoutineMenu
        name={routine.name}
        onClose={close}
        actions={[
          {
            title: 'Duplicate Routine',
            icon: 'duplicate',
            onPress: async () => {
              await data.duplicateRoutine(routine.id);
              show('Routine duplicated.');
            },
          },
          {
            title: 'Edit Routine',
            icon: 'edit',
            onPress: () => setOverlay({ type: 'rename-routine', routine }),
          },
          {
            title: 'Delete Routine',
            icon: 'close',
            destructive: true,
            onPress: () => confirmDelete(routine.name, undefined, routine.id),
          },
        ]}
      />
    );
  }
  if (overlay.type === 'folder-menu') {
    const group = overlay.group;
    return (
      <RoutineMenu
        name={group.name}
        onClose={close}
        actions={[
          {
            title: 'Rename Folder',
            icon: 'edit',
            onPress: () => setOverlay({ type: 'rename-folder', group }),
          },
          {
            title: 'Delete Folder',
            icon: 'close',
            destructive: true,
            onPress: () => confirmDelete(group.name, group.id!),
          },
        ]}
      />
    );
  }
  if (overlay.type === 'move')
    return (
      <ChoiceModal
        visible
        title={`Move ${overlay.routine.name}`}
        options={data.groups
          .filter((group) => group.id !== overlay.routine.folderId)
          .map((group) => ({ value: group.id ?? '', label: group.name }))}
        onClose={close}
        onSelect={(value) => {
          const folderId = value || null;
          const group = data.groups.find((item) => item.id === folderId)!;
          void data
            .moveRoutine(overlay.routine.id, folderId, group.routines.length)
            .then(() => show('Routine moved.'))
            .catch(() => {});
        }}
      />
    );
  return null;
}
