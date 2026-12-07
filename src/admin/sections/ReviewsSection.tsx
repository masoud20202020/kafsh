import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Star, Trash2, MessageCircleQuestion, BadgeCheck, Check, X } from 'lucide-react';
import { ApiQuestion, ApiReview, api } from '../../lib/api';
import { toPersianDigits } from '../../data/catalog';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  Field,
  Modal,
  PageHeader,
  TabBar,
  Textarea,
} from '../ui';
import { can, useAdminAuth } from '../AdminAuthContext';

export function ReviewsSection() {
  const { admin } = useAdminAuth();
  const canModerate = can(admin?.role, 'operator');
  const canDelete = can(admin?.role, 'admin');
  const [tab, setTab] = useState<'reviews' | 'questions'>('reviews');
  const [status, setStatus] = useState('pending');
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [questions, setQuestions] = useState<ApiQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ApiReview | null>(null);
  const [replyText, setReplyText] = useState('');
  const [answerTarget, setAnswerTarget] = useState<ApiQuestion | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<{ kind: 'review' | 'question'; id: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'reviews') {
        const res = await api.get<ApiReview[]>('/admin/reviews', { status }, 'admin');
        setReviews(res.data);
      } else {
        const res = await api.get<ApiQuestion[]>('/admin/questions', { status }, 'admin');
        setQuestions(res.data);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت نظرات ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, [tab, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const moderateReview = async (review: ApiReview, nextStatus: string) => {
    try {
      await api.patch(`/admin/reviews/${review.id}`, { status: nextStatus }, 'admin');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت ناموفق بود');
    }
  };

  const saveReply = async () => {
    if (!replyTarget) return;
    setSaving(true);
    try {
      await api.patch(`/admin/reviews/${replyTarget.id}`, { adminReply: replyText, status: 'approved' }, 'admin');
      setReplyTarget(null);
      setReplyText('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت پاسخ ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const saveAnswer = async () => {
    if (!answerTarget) return;
    setSaving(true);
    try {
      await api.patch(`/admin/questions/${answerTarget.id}`, { answer: answerText, status: 'approved' }, 'admin');
      setAnswerTarget(null);
      setAnswerText('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت پاسخ ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="نظرات و پرسش‌ها"
        description="تأیید، رد و پاسخ به دیدگاه‌های مشتریان"
        actions={
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="w-3.5 h-3.5" /> بازآوری
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <TabBar
          tabs={[
            { key: 'reviews', label: 'دیدگاه‌ها' },
            { key: 'questions', label: 'پرسش و پاسخ' },
          ]}
          active={tab}
          onChange={(key) => setTab(key as 'reviews' | 'questions')}
        />
        <TabBar
          tabs={[
            { key: 'pending', label: 'در انتظار' },
            { key: 'approved', label: 'تأییدشده' },
            { key: 'rejected', label: 'ردشده' },
            { key: 'all', label: 'همه' },
          ]}
          active={status}
          onChange={setStatus}
        />
      </div>

      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}

      <Card>
        {tab === 'reviews' ? (
          <DataTable
            rows={reviews}
            loading={loading}
            rowKey={(review) => review.id}
            emptyTitle="دیدگاهی با این وضعیت وجود ندارد"
            columns={[
              {
                key: 'product',
                header: 'محصول / نویسنده',
                render: (review) => (
                  <div className="min-w-[180px]">
                    <p className="font-medium text-[#111111] text-[11px]">{review.productTitle}</p>
                    <p className="text-[10px] text-[#888888]">
                      {review.author}
                      {review.verifiedBuyer && (
                        <span className="inline-flex items-center gap-0.5 text-[#1F6B3B] mr-1.5">
                          <BadgeCheck className="w-3 h-3" /> خریدار
                        </span>
                      )}
                    </p>
                  </div>
                ),
              },
              {
                key: 'rating',
                header: 'امتیاز',
                render: (review) => (
                  <span className="inline-flex items-center gap-0.5 text-[#B7791F]">
                    {Array.from({ length: review.rating }).map((_, index) => (
                      <Star key={index} className="w-3 h-3 fill-current" />
                    ))}
                  </span>
                ),
              },
              {
                key: 'body',
                header: 'متن',
                render: (review) => (
                  <div className="max-w-[320px]">
                    <p className="text-[11px] font-medium text-[#333333]">{review.title}</p>
                    <p className="text-[11px] text-[#666666] line-clamp-2 leading-relaxed">{review.comment}</p>
                    {review.adminReply && (
                      <p className="text-[10px] text-[#1B4C87] mt-1 bg-[#EFF5FF] p-1.5">پاسخ: {review.adminReply}</p>
                    )}
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'وضعیت',
                render: (review) => (
                  <Badge
                    tone={review.status === 'approved' ? 'success' : review.status === 'rejected' ? 'danger' : 'warn'}
                  >
                    {review.status === 'approved' ? 'تأییدشده' : review.status === 'rejected' ? 'ردشده' : 'در انتظار'}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                header: '',
                render: (review) => (
                  <div className="flex items-center gap-1">
                    {canModerate && review.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => moderateReview(review, 'approved')}
                        className="p-1.5 text-[#1F6B3B] hover:bg-[#F1F8F3] cursor-pointer"
                        title="تأیید"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canModerate && review.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => moderateReview(review, 'rejected')}
                        className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                        title="رد"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canModerate && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTarget(review);
                          setReplyText(review.adminReply || '');
                        }}
                        className="p-1.5 text-[#1B4C87] hover:bg-[#EFF5FF] cursor-pointer"
                        title="پاسخ"
                      >
                        <MessageCircleQuestion className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleting({ kind: 'review', id: review.id })}
                        className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        ) : (
          <DataTable
            rows={questions}
            loading={loading}
            rowKey={(question) => question.id}
            emptyTitle="پرسشی با این وضعیت وجود ندارد"
            columns={[
              {
                key: 'product',
                header: 'محصول / پرسشگر',
                render: (question) => (
                  <div className="min-w-[160px]">
                    <p className="font-medium text-[#111111] text-[11px]">{question.productTitle}</p>
                    <p className="text-[10px] text-[#888888]">{question.author}</p>
                  </div>
                ),
              },
              {
                key: 'question',
                header: 'پرسش',
                render: (question) => (
                  <div className="max-w-[300px]">
                    <p className="text-[11px] text-[#333333] leading-relaxed">{question.question}</p>
                    {question.answer && (
                      <p className="text-[10px] text-[#1F6B3B] mt-1 bg-[#F1F8F3] p-1.5">پاسخ: {question.answer}</p>
                    )}
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'وضعیت',
                render: (question) => (
                  <Badge
                    tone={question.status === 'approved' ? 'success' : question.status === 'rejected' ? 'danger' : 'warn'}
                  >
                    {question.status === 'approved' ? 'پاسخ داده‌شده' : question.status === 'rejected' ? 'ردشده' : 'بی‌پاسخ'}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                header: '',
                render: (question) =>
                  canModerate ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAnswerTarget(question);
                        setAnswerText(question.answer || '');
                      }}
                    >
                      پاسخ
                    </Button>
                  ) : null,
              },
            ]}
          />
        )}
      </Card>

      <Modal
        open={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title="پاسخ به دیدگاه"
        width="max-w-[520px]"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setReplyTarget(null)}>
              انصراف
            </Button>
            <Button size="sm" onClick={saveReply} loading={saving}>
              ثبت پاسخ
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-[11px] text-[#555555] bg-[#FAFAFA] border border-[#EFEFEF] p-2.5 leading-relaxed">
            {replyTarget?.comment}
          </p>
          <Field label="پاسخ کارشناس">
            <Textarea rows={3} value={replyText} onChange={(event) => setReplyText(event.target.value)} />
          </Field>
          <p className="text-[10px] text-[#888888]">با ثبت پاسخ، دیدگاه به‌صورت خودکار تأیید و منتشر می‌شود.</p>
        </div>
      </Modal>

      <Modal
        open={Boolean(answerTarget)}
        onClose={() => setAnswerTarget(null)}
        title="پاسخ به پرسش مشتری"
        width="max-w-[520px]"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAnswerTarget(null)}>
              انصراف
            </Button>
            <Button size="sm" onClick={saveAnswer} loading={saving}>
              ثبت پاسخ
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-[11px] text-[#555555] bg-[#FAFAFA] border border-[#EFEFEF] p-2.5 leading-relaxed">
            {answerTarget?.question}
          </p>
          <Field label="پاسخ">
            <Textarea rows={3} value={answerText} onChange={(event) => setAnswerText(event.target.value)} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.kind === 'review' ? 'حذف دیدگاه' : 'حذف پرسش'}
        message="این مورد برای همیشه حذف می‌شود. ادامه می‌دهید؟"
        loading={saving}
        onConfirm={async () => {
          if (!deleting) return;
          setSaving(true);
          try {
            if (deleting.kind === 'review') await api.del(`/admin/reviews/${deleting.id}`, 'admin');
            setDeleting(null);
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'حذف ناموفق بود');
          } finally {
            setSaving(false);
          }
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
