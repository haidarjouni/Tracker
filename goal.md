# Personal Offline Fitness Tracker

A personal, offline React Native app for Android for tracking my cutting journey and workouts. Everything is stored on my phone, with no API, backend, or database.

The app has four main areas: **Home, Body Tracking, Workouts, and Exercises.**

## 1. Body tracking

Record the following against a specific date:

- Weight.
- Waist measurement.
- Daily step count.

I can enter weight and waist in the morning, then add steps later. Each value saves independently, so I do not need to complete every field at once.

I can also view, enter, and correct records for previous dates.

## 2. Workout routines

The Workouts tab contains my saved routines. I can create, name, edit, delete, and start any routine.

Each routine contains an ordered list of exercises. For each exercise, I can:

- Add or remove sets.
- Give each set its own target weight in kilograms.
- Set a minimum and maximum target rep count for each set.
- Configure the rest time.

For example:

| Set | Target weight | Target reps |
|---|---:|---:|
| 1 | 17 kg | 12–15 |
| 2 | 17 kg | 10–12 |
| 3 | 15 kg | 12–15 |

Target reps describe what I aim to do. During the workout, I record the actual reps I complete.

I can choose exercises from the built-in library or create a custom exercise if the one I need is missing.

## 3. Active workout

Starting a routine opens a workout session based on that routine.

During the session, I can see:

- Elapsed workout duration.
- Total completed sets.
- Total workout volume.
- My exercises and their sets.
- Previous weight and reps beside each set, such as **“Previous: 17 kg × 17 reps.”**

For each set, I enter the weight and reps I actually performed, then mark it as complete.

Completing a set automatically starts its rest timer. I can increase or decrease the remaining time in **15-second increments**. When the timer ends, my phone plays a short notification sound.

During an active workout, I can also:

- Add or remove sets.
- Change weights or reps.
- Add, remove, or replace exercises.
- Adjust rest times.

I can discard an unfinished workout without saving its results or applying its changes to the routine.

## 4. Finishing and saving a workout

Pressing **Finish** stops the workout and opens a summary showing:

- Workout duration.
- Total volume.
- Total completed sets.
- Exercises performed.
- Actual weight and reps for each completed set.

Pressing **Save**:

- Saves the completed workout to my history.
- Updates the original routine with the exercise and set changes I made.
- Keeps my latest working weights available for the next workout.
- Makes my completed reps available as previous performance.

The routine retains its target rep ranges, while workout history records the actual reps performed.

Editing a routine later does not change previously saved workouts.

## 5. Offline exercise library

The app includes an exercise library stored on my phone. Exercise images are unnecessary.

I can browse the library and select exercises when creating, editing, or performing a routine.

Each exercise has a details view containing:

| Detail | What it shows |
|---|---|
| Exercise name | The exercise’s name |
| Muscles | Primary and secondary muscle groups |
| How to | Written instructions for performing it |
| History | Previous sessions containing the exercise, including dates, routine names, weights, and reps |
| Heaviest weight | The highest weight recorded in a completed set |

Exercise history follows the exercise across all routines. If I perform the same exercise in different routines, those sessions appear together in its history.

While logging an exercise, I can see its set results from the most recent saved workout containing that exercise.

## 6. Custom exercises

If the exercise I want is missing from the built-in library, I can create my own.

A custom exercise includes:

- Exercise name.
- Primary muscle group.
- Secondary muscle groups, if applicable.
- Optional written instructions.

Custom exercises are saved on my phone and work like built-in exercises. I can:

- Add them to any routine or active workout.
- Record weights and reps for each set.
- Use rest timers.
- View previous performance and exercise history.
- Track the heaviest weight lifted.

I can edit or delete custom exercises. Deleting one removes it from future selection while preserving its records in previously saved workouts.

## 7. Home dashboard

The Home tab provides an overview of my training and cutting progress.

My **latest workout** card shows:

- Routine name and workout date.
- Workout duration.
- Total volume.
- The top three exercises from that workout, ranked by volume.

My **body progress** section shows separate charts for:

- Weight.
- Waist measurement.
- Daily steps.

I can switch between **weekly, monthly, and yearly views**.

## Terms used throughout the app

| Term | Meaning |
|---|---|
| Routine | A reusable workout plan |
| Workout session | A dated record of what I actually performed |
| Target reps | The minimum–maximum rep range I aim for |
| Actual reps | The number of reps I completed |
| Completed set | A set I explicitly marked as finished |
| Volume | Weight × actual reps, added across completed sets |
