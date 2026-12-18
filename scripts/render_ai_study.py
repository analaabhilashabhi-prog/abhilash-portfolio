"""Build the AI implementation film using the portfolio's shared dot renderer."""
from functools import partial

from render_sop_study import ROOT, bars, grid, render, scene

timeline = []
add = partial(scene, timeline=timeline)


def document(x, y, lines):
    return grid(x, y, lines, 8, 18)


notes = document(172, 168, [14, 10, 13, 7])
tasks = document(426, 168, [13, 15, 8, 12])
updates = document(688, 168, [9, 12, 7, 10])
sources = [(225, 125, "Work logs", "ma"), (480, 125, "Tasks", "ma"), (737, 125, "Updates", "ma")]
add(0, "Daily handover", "What changed on the last shift?", notes + tasks + updates, sources, "gray")

summary = document(260, 155, [18, 24, 15])
exceptions = document(578, 155, [12, 9])
add(5, "AI-assisted draft", "AI can turn scattered notes into a handover.", summary + exceptions,
    [(260, 115, "Completed work", "la"), (578, 115, "Needs attention", "la"),
     (260, 260, "Three tasks closed", "la"), (578, 260, "Delivery date missing", "la")])
add(11, "Review and send", "A lead checks the exception before the report goes out.",
    document(230, 155, [18, 13, 16]) + document(575, 155, [18, 18, 7]),
    [(230, 115, "Lead review", "la"), (575, 115, "Team handover", "la"),
     (230, 255, "Date confirmed", "la"), (575, 255, "Ready to share", "la")])
add(17, "Power Platform", "I have delivered 15+ Power Platform automations.",
    grid(265, 135, [15]*3, 30, 40),
    [(480, 294, "Up to 75% less manual effort", "ma")], "green", 6)
add(23, "Loop workforce portal", "I build applications around the records people already keep.",
    document(178, 148, [12, 15, 11, 9]) + bars(395, 232, [6, 10, 8, 13, 12, 16], 24)
    + document(642, 148, [15, 10, 16, 12]),
    [(225, 285, "Attendance", "ma"), (455, 285, "Daily work", "ma"), (699, 285, "Excel / PDF", "ma")])
add(30, "Claude Technical Hub", "One application connects student records and AI projects.",
    grid(216, 136, [19]*10, 10, 12) + grid(592, 136, [12]*7, 12, 18),
    [(306, 290, "900+ certified students", "ma"), (657, 290, "160+ shipped AI projects", "ma")])
add(37, "Anala Abhilash", "AI implementation", grid(448, 167, [9]*7, 8, 8), mode="green")

if __name__ == "__main__":
    render(timeline, 41, ROOT/"public"/"ai", "implementation-1080p60.mp4",
           "implementation.webp", "AI IMPLEMENTATION", 9, None)
