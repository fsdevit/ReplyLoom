create function public.mark_review_replied(target_review_id uuid, target_variant integer)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if target_variant not between 1 and 3 then
    raise exception 'A valid reply variant is required.';
  end if;

  if not public.can_manage_review_replies(target_review_id) then
    raise exception 'You do not have permission to approve this reply.';
  end if;

  update public.reply_drafts
  set marked_published_at = now()
  where review_id = target_review_id
    and variant = target_variant
    and chosen = true;

  if not found then
    raise exception 'Choose and save a reply before marking it as posted.';
  end if;

  update public.reviews
  set status = 'replied'
  where id = target_review_id;
end;
$$;

revoke all on function public.mark_review_replied(uuid, integer) from public, anon;
grant execute on function public.mark_review_replied(uuid, integer) to authenticated;
