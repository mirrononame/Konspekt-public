# How to use Konspekt

[Українська](GUIDE.md) · **English** · [Русский](GUIDE.ru.md)

This guide is for people who have already installed the app following the [README](../README.en.md) and opened it in the browser (`http://127.0.0.1:8765`).
The subjects and lectures in the screenshots are made up; you will see your own.

## 1. Language and first launch

Open **Settings** (left menu, at the bottom). In the top right corner is **Interface language**: Українська, English or Русский.
The choice is remembered and also applies on your phone.

![Settings: language, Claude, sharing notes](img/en/settings.png)

In the same place, a bit lower:
- **USOS — timetable**. In USOSweb open "Mój plan" → "Udostępnij plan", copy the link, paste it here and press **Connect**.
  Subjects, rooms and class dates appear by themselves.
- **Local transcription (Whisper)** → **Install**. Free audio transcription on your PC. Without it, Claude transcribes the audio.
- **ePortal** (optional) → **Connect ePortal**. Materials and deadlines will be pulled in automatically.

## 2. Connect Claude (once)

The notes are written by your own Claude: it reads the app's data folder and puts the finished PDFs there.

![Connect Claude and Sharing notes](img/en/claude-share.png)

1. In Settings, find the **Connect Claude** block and press **Folder path**: the path is copied.
2. Open Claude Desktop → **Cowork** → create a project "Konspekt" and choose that path as its folder.
3. Press **Project instructions** and paste the copied text into the project instructions in Cowork.

From now on, whenever you need notes, write in a new chat of this project: **"Process new lectures"**.

## 3. Home — "Today"

![Home page](img/en/home.png)

- **Next step** — one card at the top: the nearest lab or project stage, which step you are on and when it is due. **Continue** opens exactly that step.
- **Classes today** — today's timetable. During a class, **Record** appears next to it.
- **What's next** — one list: lab steps, project stages, ePortal deadlines and new notes.
- Left menu: **Add** at the top, then **Today**, **Subjects**, **Semester**. Timetable, planner, search and settings are small at the bottom.

## 4. Add a lecture

Press **Add** at the top of the menu.

![Add lecture](img/en/add.png)

1. Drag files into the big box or click it: audio, Teams video, a presentation, board photos.
2. The app fills in subject, date and time from the timetable. Check them in **About the lecture**.
3. On the right, tick **Transcribe on this PC** and **Send to Claude for notes**.
4. Press **Save lecture**.

To record from the microphone: the **Record from microphone** button at the top of this page.

## 5. Get the notes

When lectures are waiting for Claude, a hint appears on the home page. Write **"Process new lectures"** in the Cowork project chat.
A few seconds after Claude finishes, the notes appear in the app by themselves.

![Lecture page with notes](img/en/lecture.png)

- The notes are readable right on the page. **Open PDF** is the same version for printing.
- **⋯** next to it: redo the notes, add files, change the subject or date, delete.
- On the side, **Useful here** — which lab this topic is needed for. Files, transcript and personal notes are collapsed below.

## 6. A lab — step by step

The app shows a lab, exercises or a seminar as a ladder of steps. Each next step knows what was done in the previous ones.

![Lab: steps](img/en/lab.png)

1. Open the lab, press **Add file** on the right and choose **Task description** (PDF, screenshot, photo).
2. Press **Work with Claude**: the request is copied and Claude opens on the PC. Paste it into a **new** chat of the "Konspekt" project.
   Claude writes an instruction and splits it into steps — they appear on the page.
3. The current step is expanded: what to do, how to check, and **Claude already knows** — previous steps, your files, lectures.
   Stuck or ready to move on — **Work with Claude** again: the new chat continues from this step.
4. Finished a step — **Step done**. It collapses into one line with the result, and the next step becomes current.
   If Claude recorded the step's result in the chat itself, the step is marked without you.
5. On the right, **To submit**: tick the items, and once you've handed it in, press **Submitted**.

The full instruction, class notes and transcript are collapsed below. The **.zip pack** for a phone chat is in **⋯**.

## 7. Subject and project

Open **Subjects** → the subject you need. There are three tabs:
- **Semester path**: weeks from top to bottom, lectures and labs side by side; each lab shows its current step.
- **Project**: appears if the subject has a project.
- **Materials**: subject files and links, topic plan, course map.

![Project: stages as steps](img/en/project.png)

**Project** uses the same ladder, by stages. A submitted stage is one line; the current one is expanded: goal, summary of the last chat,
**Work with Claude** and **Stage submitted**. Files are on the right, with one **Add file** button.

Two more buttons at the top of the subject page. **Script PDF** merges all notes of the subject into one file.
**Preparing for a test**: Claude makes a cheat sheet before a colloquium.

## 8. Share notes with a classmate

In Settings, the **Sharing notes** block (in the screenshot in section 2).

**To give:**
1. Tick the subjects (each shows how many notes it has).
2. If you like, expand **What else to add**: transcripts, slides, projects.
3. Type your name and press **Download pack**. Send the `.zip` any way you like.

Audio, your personal notes, grades and access keys never go into the pack.

**To receive:** drag the `.zip` into **Choose or drop a .zip** and look at what the app is going to add.
Then press **Import**. Your own notes are never overwritten.

## 9. Phone

![Phone: home](img/en/phone.png)

On the phone there are five buttons at the bottom: **Today**, **Subjects**, a big **+** (add or record a lecture), **Semester**, **More**.
How to open the app on the phone outside home (Tailscale) is described in the [README](../README.en.md#phone).

## If something is wrong

- **The notes don't appear.** Check that the app's `data` folder is selected in the Cowork chat. Then write "Process new lectures" again.
- **Wrong subject or date.** On the lecture page press **Edit**.
- **The USOS timetable doesn't update.** The "Udostępnij plan" link may be outdated: copy a new one into Settings.
