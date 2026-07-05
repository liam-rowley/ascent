-- Server-side grading + anti-cheat for shared exams.
--
-- Previously any signed-in user could read a public quiz's full `content`
-- (including the answer key) directly. Now quiz rows are owner-only at the RLS
-- level, and non-owners reach public quizzes exclusively through SECURITY
-- DEFINER RPCs that never expose correct answers before submission:
--   * list_public_quizzes()  — metadata only, no content
--   * get_exam_quiz(id)      — content with `correct`/`explanation` stripped
--   * submit_attempt(...)    — grades server-side and stores a review snapshot

-- Store the graded review alongside each attempt so results render without the
-- answer key being fetched to the client.
alter table public.attempts add column review jsonb;

-- Quizzes are now readable directly only by their owner.
drop policy "Public quizzes are readable by anyone" on public.quizzes;

-- List public quizzes (excluding the caller's own) with no answer content.
create function public.list_public_quizzes()
returns table (
  id uuid,
  title text,
  owner_id uuid,
  question_count integer,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    q.id,
    q.title,
    q.owner_id,
    jsonb_array_length(q.content -> 'questions'),
    q.updated_at
  from public.quizzes q
  where q.is_public and q.owner_id is distinct from auth.uid();
$$;

-- Return a quiz for exam rendering with the answer key removed.
create function public.get_exam_quiz(p_quiz_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_content jsonb;
  v_owner uuid;
  v_public boolean;
begin
  select content, owner_id, is_public
    into v_content, v_owner, v_public
    from public.quizzes
    where id = p_quiz_id;

  if v_content is null then
    raise exception 'Quiz not found';
  end if;
  if not (v_public or v_owner = auth.uid()) then
    raise exception 'Not authorized to view this quiz';
  end if;

  return jsonb_set(
    v_content,
    '{questions}',
    coalesce(
      (
        select jsonb_agg(
          (q - 'explanation') || jsonb_build_object(
            'options',
            (
              select coalesce(jsonb_agg(o - 'correct'), '[]'::jsonb)
              from jsonb_array_elements(q -> 'options') o
            )
          )
        )
        from jsonb_array_elements(v_content -> 'questions') q
      ),
      '[]'::jsonb
    )
  );
end;
$$;

-- Grade an attempt server-side and persist it with a review snapshot.
create function public.submit_attempt(
  p_quiz_id uuid,
  p_answers jsonb,
  p_duration integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_content jsonb;
  v_owner uuid;
  v_public boolean;
  v_threshold numeric;
  q jsonb;
  v_qid text;
  v_points numeric;
  v_total numeric := 0;
  v_earned numeric := 0;
  v_correct_ids text[];
  v_selected_ids text[];
  v_is_correct boolean;
  v_review jsonb := '[]'::jsonb;
  v_score numeric;
  v_passed boolean;
  v_attempt_id uuid;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  select content, owner_id, is_public,
         coalesce((content -> 'settings' ->> 'passThreshold')::numeric, 0)
    into v_content, v_owner, v_public, v_threshold
    from public.quizzes
    where id = p_quiz_id;

  if v_content is null then
    raise exception 'Quiz not found';
  end if;
  if not (v_public or v_owner = v_uid) then
    raise exception 'Not authorized to take this quiz';
  end if;

  for q in select * from jsonb_array_elements(v_content -> 'questions') loop
    v_qid := q ->> 'id';
    v_points := coalesce((q ->> 'points')::numeric, 1);
    v_total := v_total + v_points;

    select array(
      select o ->> 'id'
      from jsonb_array_elements(q -> 'options') o
      where (o ->> 'correct')::boolean
      order by 1
    ) into v_correct_ids;

    select array(
      select jsonb_array_elements_text(coalesce(p_answers -> v_qid, '[]'::jsonb))
      order by 1
    ) into v_selected_ids;

    v_is_correct := v_correct_ids = v_selected_ids;
    if v_is_correct then
      v_earned := v_earned + v_points;
    end if;

    v_review := v_review || jsonb_build_object(
      'questionId', v_qid,
      'correct', v_is_correct,
      'selectedOptionIds', to_jsonb(v_selected_ids),
      'correctOptionIds', to_jsonb(v_correct_ids),
      'explanation', q -> 'explanation'
    );
  end loop;

  v_score := case when v_total > 0 then (v_earned / v_total) * 100 else 0 end;
  v_passed := v_score >= v_threshold;

  insert into public.attempts (
    user_id, quiz_id, submitted_at, score_percent, passed,
    duration_seconds, answers, review
  )
  values (
    v_uid, p_quiz_id, now(), v_score, v_passed,
    p_duration, p_answers, v_review
  )
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attemptId', v_attempt_id,
    'scorePercent', v_score,
    'passed', v_passed,
    'earnedPoints', v_earned,
    'totalPoints', v_total
  );
end;
$$;

grant execute on function public.list_public_quizzes() to authenticated;
grant execute on function public.get_exam_quiz(uuid) to authenticated;
grant execute on function public.submit_attempt(uuid, jsonb, integer) to authenticated;
