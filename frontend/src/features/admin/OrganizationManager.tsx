import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { canEditAllContent, canEditContent, canReadAllContent, canReviewContent } from '../../../../shared/cms-contract';
import { organizationFields, defaultField, parseOrganization, OrganizationValidationError, imageSrc, type ContentField, type ContentImage, type OrganizationContent, type OrganizationKind } from '../../../../shared/organization-content';
import { AuthError } from './api';
import { useCms, useResource, ResourceState, ErrorNotice, Field, useOperation, Empty, RevisionBadges } from './cmsUi';
import { listOrganizations, loadOrganization, organizationAdminLink, organizationMediaScope, saveOrganization, organizationCommand } from './organizationApi';
import { MediaBrowser } from './MediaManager';
import { Modal } from '../../shared/components/ui/Modal';
import { mediaPreview } from './mediaPreview';
import { OrganizationPreview } from './OrganizationPreview';
import technicalDepartment from '../../content/eesa/departments/technical.json';
const labels = { overview: '系學會總覽', department: '系學會部門', team: '系隊' };
export function OrganizationManager({ kind }: { kind: 'department' | 'team' }) {
  const { user } = useCms();
  const list = useResource(async () => {
    const { items } = await listOrganizations(kind);
    return Promise.all(items.map(({ id }) => loadOrganization(kind, id)));
  }, [kind]);
  const records = list.data ?? [];
  const isDepartment = kind === 'department';

  return (
    <section>
      <div className="cms-page-heading">
        <div>
          <span className="eyebrow">{isDepartment ? 'STUDENT ASSOCIATION' : 'SPORTS TEAMS'}</span>
          <h1>{labels[kind]}管理</h1>
        </div>
        {isDepartment && canReadAllContent(user.role) && (
          <Link className="admin-button" to="/admin/eesa/overview">{canEditContent(user.role) ? '編輯系學會總覽' : '檢視系學會總覽'}</Link>
        )}
      </div>
      <ResourceState {...list} retry={list.reload}>
        <p className="cms-muted">共 {records.length} 筆{labels[kind]}</p>
        {records.length ? (
          <div className="cms-records">
            {records.map(({ resource, content }) => {
              const to = organizationAdminLink(kind, resource.id);
              const title = 'title' in content ? content.title : 'name' in content ? content.name : resource.id;
              const working = resource.workingRevision;

              return (
                <article className="cms-record" key={resource.id}>
                  <div>
                    <Link className="cms-record-title" to={to}>{title}</Link>
                    <p className="cms-muted">{resource.id}</p>
                    {working?.rejectionNote && <p className="cms-muted">退回原因：{working.rejectionNote}</p>}
                  </div>
                  <RevisionBadges resource={resource} />
                  <Link className="admin-action-link" to={to}>{working?.status === 'SUBMITTED' ? '檢視送審版本' : '開啟編輯'} →</Link>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty>目前沒有可編輯的內容。請確認授權，或先執行內容匯入。</Empty>
        )}
      </ResourceState>
    </section>
  );
}
function StructuredField({ field, value, change, path, kind, id, admin, locked, showHeading = true }: { field: ContentField; value: unknown; change: (value: unknown) => void; path: string; kind: OrganizationKind; id: string; admin: boolean; locked: Set<string>; showHeading?: boolean }) {
  const [choosing, setChoosing] = useState(false);
  const absent = value === undefined || value === null;
  if ((field.optional || field.nullable) && absent) return <div className="cms-toolbar"><span>{field.label}：{value === null ? '未提供' : '未啟用'}</span><button type="button" onClick={() => change(defaultField({ ...field, nullable: false, optional: false }))}>啟用{field.label}</button></div>;
  const remove = field.optional || field.nullable ? <button type="button" onClick={() => change(field.nullable ? null : undefined)}>停用{field.label}</button> : null;
  if (field.type === 'object') {
    const record = (value ?? {}) as Record<string, unknown>;
    return <section className="cms-panel">{showHeading && <h3>{field.label}</h3>}{remove}{Object.entries(field.fields!).filter(([key]) => !field.fields?.type?.choices?.includes('paragraph') || (key !== 'text' && key !== 'items') || (record.type === 'list' ? key === 'items' : key === 'text')).map(([key, original]) => { const f = field.fields?.type?.choices?.includes('paragraph') && (key === 'text' || key === 'items') ? { ...original, optional: false } : original; return <StructuredField key={key} field={f} value={record[key]} change={next => { if (key === 'type' && field.fields?.type?.choices?.includes('paragraph')) { change(next === 'list' ? { type: next, items: [] } : { type: next, text: '' }); return; } const updated = { ...record, [key]: next }; if (next === undefined) delete updated[key]; change(updated); }} path={`${path}.${key}`} kind={kind} id={id} admin={admin} locked={locked} />; })}</section>;
  }
  if (field.type === 'array') {
    const items = (value ?? []) as unknown[];
    return <section className="cms-list-editor">{showHeading && <h3>{field.label}</h3>}{remove}{items.map((item, i) => <div key={i} className="cms-nested"><div className="cms-toolbar"><strong>{field.label} {i + 1}</strong><button type="button" disabled={i === 0} onClick={() => { const next = [...items]; [next[i-1], next[i]] = [next[i], next[i-1]]; change(next); }}>上移</button><button type="button" disabled={i === items.length-1} onClick={() => { const next = [...items]; [next[i+1], next[i]] = [next[i], next[i+1]]; change(next); }}>下移</button><button type="button" onClick={() => change(items.filter((_, index) => index !== i))}>移除</button></div><StructuredField field={field.item!} value={item} change={next => change(items.map((old, index) => index === i ? next : old))} path={`${path}.${i}`} kind={kind} id={id} admin={admin} locked={locked} /></div>)}<button type="button" onClick={() => change([...items, defaultField(field.item!)])}>新增{field.label}</button></section>;
  }
  if (field.type === 'image') {
    const img: ContentImage = typeof value === 'string' ? { src: value, alt: field.label } : value as ContentImage;
    return <section className="cms-image-field"><h4>{field.label}</h4>{img?.missing ? <p>原有圖片預留項目</p> : imageSrc(img) && <img src={mediaPreview(imageSrc(img))} alt={img.alt} />}<Field label={`${field.label}替代文字`} path={`${path}.alt`}><input value={img?.alt ?? ''} maxLength={500} onChange={e => change({ ...img, alt: e.target.value })} /></Field><p className="cms-muted">{img?.src}</p><div className="cms-toolbar">{remove}<button type="button" onClick={() => setChoosing(true)}>從媒體庫選取{field.label}</button></div>{choosing && <Modal open title={`選取${field.label}`} onClose={() => setChoosing(false)}><MediaBrowser scope={organizationMediaScope(kind, id)} onSelect={(src, alt) => { change({ src, alt }); setChoosing(false); }} /></Modal>}</section>;
  }
  if (field.type === 'choice') return <Field label={field.label} path={path}><select value={String(value ?? '')} onChange={e => change(e.target.value)}>{field.choices!.map(choice => <option key={choice}>{choice}</option>)}</select>{remove}</Field>;
  if (field.type === 'boolean') {
    return <Field label={field.label} path={path}>
      <select value={value === true ? 'show' : 'hide'} onChange={event => change(event.target.value === 'show')}>
        <option value="show">顯示</option>
        <option value="hide">隱藏</option>
      </select>
    </Field>;
  }
  const isIdentity = /\.(id|slug)$/.test(path);
  const disabled = path === 'content.id' || (path === 'content.order' && !admin) || (isIdentity && locked.has(`${path.replace(/\.\d+\./g, '.*.')}=${value}`));
  return <div><Field label={field.label} path={path}>{field.type === 'number' ? <input type="number" min={0} disabled={disabled} value={Number(value ?? 0)} onChange={e => change(Number(e.target.value))} /> : <textarea rows={path.endsWith('.id') || path.endsWith('.slug') ? 1 : 3} readOnly={disabled} value={String(value ?? '')} maxLength={20000} onChange={e => change(e.target.value)} />}</Field>{remove}</div>;
}
const editorSections = {
  overview: [
    { label: '橫幅與簡介', keys: ['title', 'introduction', 'bannerImage', 'bannerAlt'] },
    { label: '部門資訊', keys: ['departmentsTitle', 'departmentsDescription'] },
    { label: '會長訊息', keys: ['presidentTitle', 'presidentMessage'] },
  ],
  department: [
    { label: '基本資料', keys: ['id', 'order', 'title', 'nameEn', 'cardDescription'] },
    { label: '介紹與圖片', keys: ['cardImage', 'bannerImage', 'groupPhotoImage', 'introParagraphs', 'memberDescription'] },
    { label: '部門活動', keys: ['activities'] },
    { label: '側欄與延伸內容', keys: ['extraSidebarItems', 'skills', 'experiences'] },
  ],
  team: [
    { label: '基本資料', keys: ['id', 'order', 'name'] },
    { label: '介紹與圖片', keys: ['photo', 'ballIcon', 'aboutImg', 'intro'] },
    { label: '練習時間', keys: ['schedule'] },
    { label: '系隊活動', keys: ['activities'] },
    { label: '聯絡與入隊', keys: ['contact'] },
  ],
} satisfies Record<OrganizationKind, { label: string; keys: string[] }[]>;
const technicalEditorSections = [...editorSections.department, { label: '高中生參訪', keys: ['highSchoolVisit'] }];

export function OrganizationEditor({ kind }: { kind: OrganizationKind }) {
  const { id: routeId } = useParams();
  const id = kind === 'overview' ? 'overview' : routeId!;
  const resource = useResource(() => loadOrganization(kind, id), [kind, id]);
  const [content, setContent] = useState<OrganizationContent>();
  const [preview, setPreview] = useState<OrganizationContent>();
  const [sectionIndex, setSectionIndex] = useState(0);
  const { user, dirty, setDirty } = useCms();
  const op = useOperation();

  useEffect(() => {
    setSectionIndex(0);
    op.setError(undefined);
    op.setMessage('');
  }, [kind, id]);
  useEffect(() => {
    setContent(resource.data?.content);
    setPreview(undefined);
    setDirty(false);
  }, [resource.data, kind, id, setDirty]);

  const sections = kind === 'department' && id === 'technical' ? technicalEditorSections : editorSections[kind];
  const section = sections[sectionIndex] ?? sections[0];
  const fields = op.error instanceof OrganizationValidationError || op.error instanceof AuthError
    ? op.error.fieldErrors
    : undefined;

  useEffect(() => {
    const firstField = fields?.[0]?.path.split('.')[1];
    if (!firstField) return;
    const index = sections.findIndex(({ keys }) => keys.includes(firstField));
    if (index !== -1) {
      setSectionIndex(index);
      setPreview(undefined);
    }
  }, [fields, sections]);

  const row = resource.data?.resource;
  const readonly = row?.workingRevision?.status === 'SUBMITTED';
  const canEdit = canEditContent(user.role);
  const canReview = canReviewContent(user.role);
  const title = content ? ('name' in content ? content.name : content.title) : '';
  const locked = new Set<string>();

  function collect(value: unknown, path: string) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      const childPath = path + '.' + key;
      if (key === 'id' || key === 'slug') {
        locked.add(childPath.replace(/\.\d+\./g, '.*.') + '=' + child);
      } else {
        collect(child, childPath);
      }
    }
  }

  resource.data?.revisions
    .filter(revision => revision.status === 'PUBLISHED')
    .forEach(revision => collect(revision.content, 'content'));

  async function save() {
    if (!content || !row) return;
    const parsed = parseOrganization(kind, content, id);
    await saveOrganization(kind, id, row.version, parsed);
    setDirty(false);
    resource.reload();
    op.setMessage('草稿已儲存。');
  }

  async function command(name: string, extra = {}) {
    if (!row) return;
    await organizationCommand(kind, id, name, row.version, extra);
    setDirty(false);
    resource.reload();
  }

  function updateField(key: string, value: unknown) {
    if (!content) return;
    const next = { ...content, [key]: value };
    if (value === undefined) delete next[key as keyof OrganizationContent];
    setContent(next);
    setDirty(true);
  }

  return (
    <section className="cms-editor cms-organization-editor">
      <Link className="admin-action-link" to={kind === 'team' ? '/admin/teams' : '/admin/eesa'}>
        {kind === 'team' ? '← 系隊管理' : '← 系學會部門管理'}
      </Link>
      <div className="cms-page-heading">
        <div>
          <h1>{title || labels[kind]}</h1>
          <p className="cms-muted">{id}</p>
        </div>
        {row && <RevisionBadges resource={row} />}
      </div>
      <ResourceState {...resource} retry={resource.reload}>
        {content && row && (
          <>
            <div className="cms-editor-actions">
              <span role="status">
                {op.pending ? '處理中…' : dirty ? '尚未儲存' : op.message || '已儲存'}
              </span>
              <div className="cms-toolbar">
                {canEdit && !readonly && (
                  <button type="button" className="admin-button" disabled={op.pending} onClick={() => void op.run(save)}>
                    儲存草稿
                  </button>
                )}
                <button type="button" disabled={op.pending} onClick={() => void op.run(async () => {
                  setPreview(preview ? undefined : parseOrganization(kind, content, id));
                })}>
                  {preview ? (canEdit ? '返回編輯' : '返回內容') : '預覽'}
                </button>
                {canEdit && row.workingRevision?.status === 'DRAFT' && (
                  <button type="button" disabled={op.pending || dirty} onClick={() => void op.run(() => command('submit'))}>
                    送審
                  </button>
                )}
                {row.canWithdraw && (
                  <button type="button" disabled={op.pending} onClick={() => void op.run(() => command('withdraw'))}>
                    撤回送審
                  </button>
                )}
                {readonly && canReview && (
                  <>
                    <button type="button" className="admin-button" disabled={op.pending} onClick={() => {
                      if (window.confirm('確定發布目前送審版本？')) void op.run(() => command('publish'));
                    }}>
                      發布送審版本
                    </button>
                    <button type="button" disabled={op.pending} onClick={() => {
                      const reason = window.prompt('退回原因');
                      if (reason) void op.run(() => command('reject', { reason }));
                    }}>
                      退回
                    </button>
                  </>
                )}
                {row.publishedRevisionId && canReview && (
                  <button type="button" disabled={op.pending || dirty} onClick={() => {
                    if (window.confirm('確定下架此資源？')) void op.run(() => command('unpublish'));
                  }}>
                    下架
                  </button>
                )}
              </div>
            </div>
            <ErrorNotice error={op.error} retry={() => {
              if (!dirty || window.confirm('重新載入會放棄未儲存內容，確定繼續？')) {
                op.setError(undefined);
                resource.reload();
              }
            }} />
            {!!fields?.length && (
              <ul className="cms-notice cms-error" role="alert">
                {fields.map((field, index) => <li key={index}>{field.path}：{field.message}</li>)}
              </ul>
            )}
            {row.workingRevision?.rejectionNote && (
              <p className="cms-notice cms-error">退回原因 · {row.workingRevision.rejectionNote}</p>
            )}
            {readonly && <p className="cms-notice">送審版本已凍結。撤回或退回後可繼續修改。</p>}

            {preview ? (
              <OrganizationPreview key={JSON.stringify(preview)} kind={kind} id={id} content={preview} startAtVisit={section.keys.includes('highSchoolVisit')} />
            ) : (
              <>
                <nav className="cms-section-tabs" aria-label="編輯區域">
                  {sections.map(({ label }, index) => (
                    <button type="button" key={label} aria-pressed={section === sections[index]} onClick={() => setSectionIndex(index)}>
                      {label}
                    </button>
                  ))}
                </nav>
                <fieldset disabled={!canEdit || readonly || op.pending} aria-label={section.label}>
                  <section className="cms-panel cms-organization-fields">
                    <h2>{section.label}</h2>
                    {section.keys.map(key => {
                      const field = organizationFields[kind].fields![key];
                      const value = (content as unknown as Record<string, unknown>)[key];
                      if (key === 'highSchoolVisit' && !value) {
                        return <div key={key} className="cms-toolbar">
                          <span>{value === null ? '此版本已停用參訪專頁。' : '可帶入專案提供的首版內容進行編輯。'}</span>
                          {canEdit && !readonly && <>
                            <button type="button" onClick={() => updateField(key, structuredClone(technicalDepartment.highSchoolVisit))}>帶入首版內容與成品照</button>
                            {value === undefined && <button type="button" onClick={() => updateField(key, null)}>停用預設首版</button>}
                          </>}
                        </div>;
                      }
                      return (
                        <StructuredField
                          key={key}
                          field={field}
                          value={value}
                          change={next => updateField(key, next)}
                          path={'content.' + key}
                          kind={kind}
                          id={id}
                          admin={canEditAllContent(user.role)}
                          locked={locked}
                          showHeading={field.label !== section.label}
                        />
                      );
                    })}
                  </section>
                </fieldset>
              </>
            )}

            <section className="cms-panel">
              <h2>歷史版本</h2>
              {resource.data?.revisions.map(revision => (
                <div className="cms-toolbar" key={revision.id}>
                  <span>版本 {revision.number} · {revision.status}</span>
                  <button type="button" onClick={() => setPreview(revision.content)}>預覽此版本</button>
                  {canEdit && <button type="button" disabled={op.pending || dirty || !!row.workingRevisionId} onClick={() => {
                    if (window.confirm('將此版本還原為新草稿？')) {
                      void op.run(() => command('restore', { revisionId: revision.id }));
                    }
                  }}>
                    還原為新草稿
                  </button>}
                </div>
              ))}
            </section>
          </>
        )}
      </ResourceState>
    </section>
  );
}
