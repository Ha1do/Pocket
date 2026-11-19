-- University subjects: how the grade is split between zápočet (credit) and skúška (exam),
-- and how many absences are allowed.
CREATE TABLE subject (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name           VARCHAR(200) NOT NULL,
    code           VARCHAR(30),
    -- SPLIT: credit part + exam (e.g. 40/60); CLASSIFIED: everything is earned during the semester
    grading        VARCHAR(20)  NOT NULL DEFAULT 'SPLIT',
    credit_points  INT          NOT NULL DEFAULT 40,
    credit_min     INT,
    exam_points    INT          NOT NULL DEFAULT 60,
    absence_limit  INT          NOT NULL DEFAULT 3,
    notes          TEXT,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT subject_points_valid CHECK (credit_points > 0 AND exam_points >= 0),
    CONSTRAINT subject_credit_min_valid CHECK (credit_min IS NULL OR (credit_min >= 0 AND credit_min <= credit_points)),
    CONSTRAINT subject_absence_limit_valid CHECK (absence_limit >= 0)
);

-- A class in the weekly schedule can belong to a subject
ALTER TABLE schedule_entry
    ADD COLUMN subject_id          BIGINT REFERENCES subject (id) ON DELETE SET NULL,
    ADD COLUMN class_type          VARCHAR(20),
    ADD COLUMN attendance_required BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX schedule_entry_subject_idx ON schedule_entry (subject_id);

-- Tests, assignments, projects and the exam itself
CREATE TABLE assessment (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject_id     BIGINT        NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
    title          VARCHAR(200)  NOT NULL,
    kind           VARCHAR(20)   NOT NULL DEFAULT 'ASSIGNMENT',
    part           VARCHAR(10)   NOT NULL DEFAULT 'CREDIT',
    -- The class it belongs to; with at_class it takes place during that class (a test)
    class_entry_id BIGINT        REFERENCES schedule_entry (id) ON DELETE SET NULL,
    at_class       BOOLEAN       NOT NULL DEFAULT FALSE,
    due_date       DATE,
    due_time       TIME,
    max_points     NUMERIC(6, 2),
    points         NUMERIC(6, 2),
    completed_at   TIMESTAMPTZ,
    notes          TEXT,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT assessment_due_time_needs_date CHECK (due_time IS NULL OR due_date IS NOT NULL),
    CONSTRAINT assessment_points_valid CHECK (
        (max_points IS NULL OR max_points >= 0) AND
        (points IS NULL OR (points >= 0 AND (max_points IS NULL OR points <= max_points)))
    )
);

CREATE INDEX assessment_subject_idx ON assessment (subject_id);
CREATE INDEX assessment_due_date_idx ON assessment (due_date);

-- A missed day of a subject. Skipping a lecture and an exercise on the same day counts once.
CREATE TABLE absence (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject_id  BIGINT       NOT NULL REFERENCES subject (id) ON DELETE CASCADE,
    date        DATE         NOT NULL,
    note        VARCHAR(200),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT absence_once_per_day UNIQUE (subject_id, date)
);

-- Work sessions planned for an assessment ("study for the test on Tuesday")
ALTER TABLE task
    ADD COLUMN assessment_id BIGINT REFERENCES assessment (id) ON DELETE SET NULL;

CREATE INDEX task_assessment_idx ON task (assessment_id);
