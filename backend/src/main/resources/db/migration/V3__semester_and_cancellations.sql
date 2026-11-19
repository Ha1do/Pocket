-- The teaching period. Single row: classes of subjects repeat only inside it.
CREATE TABLE semester (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    start_date  DATE        NOT NULL,
    weeks       INT         NOT NULL DEFAULT 13,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT semester_weeks_valid CHECK (weeks BETWEEN 1 AND 52)
);

-- "No class on this day": one occurrence of a weekly entry is skipped
CREATE TABLE schedule_cancellation (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    schedule_entry_id BIGINT       NOT NULL REFERENCES schedule_entry (id) ON DELETE CASCADE,
    date              DATE         NOT NULL,
    note              VARCHAR(200),
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT schedule_cancellation_once UNIQUE (schedule_entry_id, date)
);

CREATE INDEX schedule_cancellation_date_idx ON schedule_cancellation (date);
