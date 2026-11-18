-- Tasks: either a free-floating to-do (priority + optional deadline)
-- or a block planned on a specific day/time.
CREATE TABLE task (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title        VARCHAR(200) NOT NULL,
    notes        TEXT,
    status       VARCHAR(20)  NOT NULL DEFAULT 'TODO',
    priority     VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM',
    planned_date DATE,
    start_time   TIME,
    end_time     TIME,
    due_date     DATE,
    due_time     TIME,
    location     VARCHAR(200),
    completed_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT task_time_needs_date CHECK (start_time IS NULL OR planned_date IS NOT NULL),
    CONSTRAINT task_end_after_start CHECK (end_time IS NULL OR (start_time IS NOT NULL AND end_time > start_time)),
    CONSTRAINT task_due_time_needs_date CHECK (due_time IS NULL OR due_date IS NOT NULL)
);

CREATE INDEX task_planned_date_idx ON task (planned_date);
CREATE INDEX task_status_idx ON task (status);

-- Recurring weekly activities: university classes, work shifts, gym, ...
CREATE TABLE schedule_entry (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title       VARCHAR(200) NOT NULL,
    kind        VARCHAR(20)  NOT NULL DEFAULT 'CLASS',
    day_of_week VARCHAR(10)  NOT NULL,
    start_time  TIME         NOT NULL,
    end_time    TIME         NOT NULL,
    location    VARCHAR(200),
    notes       TEXT,
    valid_from  DATE,
    valid_until DATE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT schedule_end_after_start CHECK (end_time > start_time),
    CONSTRAINT schedule_valid_range CHECK (valid_until IS NULL OR valid_from IS NULL OR valid_until >= valid_from)
);

CREATE INDEX schedule_entry_day_idx ON schedule_entry (day_of_week);

-- Things I bought: what, where it is stored, whether it is shared, when it expires.
CREATE TABLE inventory_item (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         VARCHAR(200)  NOT NULL,
    storage      VARCHAR(20)   NOT NULL DEFAULT 'FRIDGE',
    quantity     NUMERIC(10, 2),
    unit         VARCHAR(20),
    shared       BOOLEAN       NOT NULL DEFAULT FALSE,
    purchased_on DATE,
    expires_on   DATE,
    notes        TEXT,
    consumed_at  TIMESTAMPTZ,
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT inventory_quantity_positive CHECK (quantity IS NULL OR quantity >= 0)
);

CREATE INDEX inventory_item_expires_idx ON inventory_item (expires_on) WHERE consumed_at IS NULL;
