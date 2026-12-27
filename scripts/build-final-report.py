from pathlib import Path
import re,shutil,json,zipfile,html,argparse
from xml.sax.saxutils import escape
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT,TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,PageBreak,Image as PDFImage,Preformatted,KeepTogether
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
parser=argparse.ArgumentParser(description='Build the Traditional Chinese final-report PDFs, editable Word and upload bundle.')
parser.add_argument('--font-dir',type=Path,required=True,help='Directory containing NotoSansTC-regular.ttf, NotoSansTC-bold.ttf and OFL.txt')
parser.add_argument('--output',type=Path,default=Path('outputs/final-report'))
args=parser.parse_args()
root=Path(__file__).resolve().parents[1];out=args.output.resolve();out.mkdir(parents=True,exist_ok=True)
fontroot=args.font_dir.resolve()
for name in ['regular','bold']:pdfmetrics.registerFont(TTFont('NotoTC-'+name,str(fontroot/f'NotoSansTC-{name}.ttf')))
pdfmetrics.registerFontFamily('NotoTC-regular',normal='NotoTC-regular',bold='NotoTC-bold',italic='NotoTC-regular',boldItalic='NotoTC-bold')
# A stand-alone topology drawing; no user data or screenshots are used.
w,h=1440,1040;im=Image.new('RGB',(w,h),'#fcfaf7');d=ImageDraw.Draw(im)
f=ImageFont.truetype(str(fontroot/'NotoSansTC-regular.ttf'),24);fb=ImageFont.truetype(str(fontroot/'NotoSansTC-bold.ttf'),29);small=ImageFont.truetype(str(fontroot/'NotoSansTC-regular.ttf'),21)
d.text((55,20),'心海獸｜正式會員功能系統拓撲',font=fb,fill='#51475f')
nodes={
'client':((500,90,940,235),['手機／電腦瀏覽器','原生 HTML・CSS・JavaScript','響應式互動與結果呈現']),
'local':((35,90,395,235),['裝置暫存與主動匯出','草稿／待儲存佇列','PNG・Markdown・JSON']),
'worker':((75,320,555,450),['Sites／Cloudflare Worker','靜態檔與同來源 /api 代理']),
'auth':((880,320,1360,450),['Supabase Auth','驗證會員、發出使用者權杖']),
'edge':((75,600,555,730),['Supabase Edge Function','驗證身分、權限與後端計分']),
'rpc':((650,600,950,730),['固定操作 RPC v4','原子交易／版本保護']),
'google':((1010,600,1385,730),['Google／Email','OAuth／Magic Link','Email 現階段為團隊測試']),
'db':((445,850,1095,980),['Supabase PostgreSQL','heartsea 私有資料表與 RLS','會員紀錄、固定題庫與結果快照'])}
def arrow(points,label,xy):
 d.line(points,fill='#8a7a98',width=3)
 x,y=points[-1];px,py=points[-2]
 if x>px:tri=[(x,y),(x-13,y-7),(x-13,y+7)]
 elif x<px:tri=[(x,y),(x+13,y-7),(x+13,y+7)]
 elif y>py:tri=[(x,y),(x-7,y-13),(x+7,y-13)]
 else:tri=[(x,y),(x-7,y+13),(x+7,y+13)]
 d.polygon(tri,fill='#8a7a98');d.text(xy,label,font=small,fill='#64586e',stroke_width=3,stroke_fill='#fcfaf7')
arrow([(500,160),(395,160)],'',(0,0))
d.text((399,180),'暫存／匯出',font=ImageFont.truetype(str(fontroot/'NotoSansTC-regular.ttf'),17),fill='#64586e')
arrow([(625,235),(625,270),(315,270),(315,320)],'HTTPS API＋會員權杖',(165,285))
arrow([(830,235),(830,270),(1120,270),(1120,320)],'登入／取回權杖',(925,285))
arrow([(315,450),(315,600)],'固定目的地代理',(85,501))
arrow([(485,600),(485,535),(1050,535),(1050,450)],'向 Auth 驗證使用者身分',(570,489))
arrow([(1200,450),(1200,600)],'外部驗證／寄信',(1214,500))
arrow([(555,660),(650,660)],'伺服器憑證',(557,563))
arrow([(800,730),(800,850)],'固定操作・資料歸屬限制',(817,775))
for k,(box,lines) in nodes.items():
 fill='#edf2f6' if k in ['auth','db'] else '#f5edf1' if k in ['client','edge'] else '#fff9ed'
 d.rounded_rectangle(box,radius=17,fill=fill,outline='#c5b7a1',width=2)
 x1,y1,x2,y2=box;lineh=38;top=(y1+y2)/2-len(lines)*lineh/2
 for i,line in enumerate(lines):
  font=fb if i==0 else f;bounds=d.textbbox((0,0),line,font=font);tw=bounds[2]-bounds[0];d.text(((x1+x2-tw)/2,top+i*lineh),line,font=font,fill='#51475f')
d.text((50,995),'註：舊 D1 綁定僅供回復，不在現行主要資料路徑。圖中不含任何憑證。',font=small,fill='#706575')
architecture=root/'docs/report/architecture.png';im.save(architecture,optimize=True);shutil.copy2(architecture,out/'系統拓撲圖.png');shutil.copy2(root/'docs/report/architecture.mmd',out/'系統拓撲圖.mmd')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle('BodyTC',fontName='NotoTC-regular',fontSize=10.5,leading=17,spaceAfter=8,wordWrap='CJK',allowWidows=0,allowOrphans=0,textColor=colors.HexColor('#34313c')))
styles.add(ParagraphStyle('H1TC',parent=styles['BodyTC'],fontName='NotoTC-bold',fontSize=23,leading=34,spaceBefore=15,spaceAfter=18,textColor=colors.HexColor('#67536d')))
styles.add(ParagraphStyle('H2TC',parent=styles['BodyTC'],fontName='NotoTC-bold',fontSize=16,leading=24,spaceBefore=12,spaceAfter=14,keepWithNext=True))
styles.add(ParagraphStyle('H3TC',parent=styles['BodyTC'],fontName='NotoTC-bold',fontSize=12,leading=19,spaceBefore=10,spaceAfter=7,keepWithNext=True))
styles.add(ParagraphStyle('CellTC',parent=styles['BodyTC'],fontSize=9,leading=14,spaceAfter=0))
styles.add(ParagraphStyle('CodeTC',parent=styles['BodyTC'],fontSize=8,leading=12,backColor=colors.HexColor('#f4f1ed'),borderPadding=8,spaceBefore=6,spaceAfter=12))
styles.add(ParagraphStyle('FootTC',parent=styles['BodyTC'],fontSize=8,leading=11,textColor=colors.HexColor('#817184')))
def inline(s):
 s=escape(s);s=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lambda m:f'<link href="{m[2]}" color="#67536d">{m[1]}</link>',s)
 s=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',s);s=re.sub(r'`([^`]+)`',r'\1',s);return s

def parse(md):
 lines=md.splitlines();i=0;result=[]
 while i<len(lines):
  s=lines[i].strip()
  if not s:i+=1;continue
  if s=='<!-- PAGEBREAK -->':result.append(('break',None));i+=1;continue
  if s.startswith('```'):
   block=[];lang=s[3:];i+=1
   while i<len(lines) and not lines[i].startswith('```'):block.append(lines[i]);i+=1
   result.append(('code','\n'.join(block)));i+=1;continue
  if s.startswith('|'):
   rows=[]
   while i<len(lines) and lines[i].strip().startswith('|'):
    row=[v.strip() for v in lines[i].strip().strip('|').split('|')]
    if not all(re.fullmatch(r':?-+:?',v or '') for v in row):rows.append(row)
    i+=1
   result.append(('table',rows));continue
  img=re.match(r'!\[([^\]]*)\]\(([^)]+)\)',s)
  if img:result.append(('image',(img.group(1),img.group(2))));i+=1;continue
  head=re.match(r'^(#{1,3})\s+(.+)$',s)
  if head:result.append(('h'+str(len(head.group(1))),head.group(2)));i+=1;continue
  bullet=re.match(r'^(?:- |\d+\. )(.+)$',s)
  if bullet:result.append(('bullet',bullet.group(1)));i+=1;continue
  paragraph=[s];i+=1
  while i<len(lines) and lines[i].strip() and not re.match(r'^(#|\||```|!\[|<!--|- |\d+\. )',lines[i].strip()):paragraph.append(lines[i].strip());i+=1
  result.append(('p',' '.join(paragraph)))
 return result

def footer(canvas,doc):
 canvas.saveState();canvas.setFont('NotoTC-regular',8);canvas.setFillColor(colors.HexColor('#82738a'));canvas.drawString(45,25,'心海獸｜期末專案資料');canvas.drawRightString(A4[0]-45,25,str(doc.page));canvas.restoreState()
def make_pdf(source,target):
 blocks=parse(source.read_text());story=[];faq_sections=[]
 for kind,value in blocks:
  if source.name=='FAQ.md' and kind in ['h1','h2','h3']:
   faq_sections.append((len(story),kind=='h3' and bool(re.match(r'^\d+｜',value))))
  if kind=='break':story.append(PageBreak())
  elif kind=='image':
   p=source.parent/value[1];img=Image.open(p);width=495;story.append(PDFImage(str(p),width=width,height=width*img.height/img.width));story.append(Spacer(1,8))
  elif kind=='table':
   columns=max(map(len,value));cells=[[Paragraph(inline(c),styles['CellTC']) for c in row] for row in value]
   widths=([190,305] if columns==2 and value[0][0]=='設定' else [105,390] if columns==2 else [78,177,240] if columns==3 else [495/columns]*columns)
   table=Table(cells,colWidths=widths,repeatRows=1,hAlign='LEFT');table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#ebe5ef')),('GRID',(0,0),(-1,-1),.4,colors.HexColor('#d8ced9')),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]));story.extend([table,Spacer(1,12)])
  elif kind=='code':
   wrapped=[]
   for line in value.splitlines():
    while len(line)>85:wrapped.append(line[:85]);line='  '+line[85:]
    wrapped.append(line)
   story.append(Preformatted('\n'.join(wrapped),styles['CodeTC']))
  else:
   sty=styles.get({'h1':'H1TC','h2':'H2TC','h3':'H3TC'}.get(kind,'BodyTC'));text=inline(value)
   if kind=='bullet':text='• '+text
   story.append(Paragraph(text,sty))
 if faq_sections:
  grouped=story[:faq_sections[0][0]];prefix=[]
  for i,(start,question) in enumerate(faq_sections):
   end=faq_sections[i+1][0] if i+1<len(faq_sections) else len(story)
   section=story[start:end]
   if not question and i+1<len(faq_sections) and faq_sections[i+1][1]:
    prefix=section;continue
   section=prefix+section;prefix=[]
   grouped.extend([KeepTogether(section)] if question or i==len(faq_sections)-1 else section)
  story=grouped
 doc=SimpleDocTemplate(str(target),pagesize=A4,rightMargin=45,leftMargin=45,topMargin=40,bottomMargin=42,title=source.stem,author='心海獸專案',pageCompression=1)
 doc.build(story,onFirstPage=footer,onLaterPages=footer)
 return blocks

def east_asia(style,name='Microsoft JhengHei'):
 style.font.name=name;style.element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'),name)
def make_docx(source,target):
 doc=Document();section=doc.sections[0];section.page_width=Inches(8.27);section.page_height=Inches(11.69);section.left_margin=section.right_margin=Inches(.7);section.top_margin=section.bottom_margin=Inches(.65)
 for name in ['Normal','Title','Heading 1','Heading 2','Heading 3']:east_asia(doc.styles[name])
 doc.styles['Normal'].font.size=Pt(10.5);doc.styles['Normal'].paragraph_format.space_after=Pt(7)
 doc.styles['Normal'].paragraph_format.line_spacing=1.3
 doc.core_properties.title='心海獸｜'+('完整部署流程' if source.name=='DEPLOYMENT.md' else '期末專案說明書');doc.core_properties.author='心海獸專案'
 for kind,value in parse(source.read_text()):
  if kind=='break':doc.add_page_break()
  elif kind=='image':doc.add_picture(str(source.parent/value[1]),width=Inches(6.7))
  elif kind=='table':
   table=doc.add_table(rows=1,cols=len(value[0]));table.style='Light Shading Accent 1'
   for j,c in enumerate(value[0]):table.rows[0].cells[j].text=c
   for row in value[1:]:
    cells=table.add_row().cells
    for j,c in enumerate(row):cells[j].text=c
  elif kind=='code':
   p=doc.add_paragraph();r=p.add_run(value);r.font.name='Consolas';r.font.size=Pt(8);r._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'),'Microsoft JhengHei')
  else:
   clean=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'\1（\2）',value).replace('**','').replace('`','')
   if kind.startswith('h'):doc.add_heading(clean,level=int(kind[1]))
   elif kind=='bullet':doc.add_paragraph(clean,style='List Bullet')
   else:doc.add_paragraph(clean)
 section.footer.paragraphs[0].text='心海獸｜期末專案資料　請於繳交前完成封面與公開驗收'
 doc.save(target)

files=[('docs/DEPLOYMENT-COMMANDS.md','心海獸_部署指令速查'),('docs/FINAL-SUBMISSION-GUIDE.md','心海獸_期末報告完成指南'),('docs/FAQ.md','心海獸_常見排錯FAQ'),('docs/report/PROJECT-REPORT.md','心海獸_專案說明書'),('docs/FINAL-DEMO.md','心海獸_五分鐘Demo排練稿'),('docs/DEPLOYMENT.md','心海獸_部署流程'),('docs/DEFENSE.md','心海獸_技術與合規答辯'),('docs/REPORT-CHECKLIST.md','心海獸_上傳檢查表')]
for src,name in files:
 source=root/src;make_pdf(source,out/(name+'.pdf'))
 (out/(name+'.md')).write_text(source.read_text().replace('](architecture.png)','](系統拓撲圖.png)').replace('](report/architecture.png)','](系統拓撲圖.png)'))
make_docx(root/'docs/report/PROJECT-REPORT.md',out/'心海獸_專案說明書_可編輯.docx')
make_docx(root/'docs/DEPLOYMENT.md',out/'心海獸_部署流程_可編輯.docx')
shutil.copy2(out/'心海獸_部署流程.pdf',out.parent/'Heartsea_Current_Deployment_Flow.pdf')
shutil.copy2(out/'心海獸_部署流程_可編輯.docx',out.parent/'Heartsea_Current_Deployment_Flow.docx')
(out.parent/'Heartsea_Current_Deployment_Flow.txt').write_text((root/'docs/DEPLOYMENT.md').read_text(),encoding='utf-8')
shutil.copy2(out/'心海獸_常見排錯FAQ.pdf',out.parent/'Heartsea_FAQ.pdf')
(out.parent/'Heartsea_FAQ.txt').write_text((root/'docs/FAQ.md').read_text(),encoding='utf-8')
shutil.copy2(root/'docs/report/current-deployment-status.json',out/'目前部署查核.json')
shutil.copy2(root/'docs/report/VERIFICATION.md',out/'驗證範圍與待辦.md');shutil.copy2(root/'docs/report/public-deployment-check.json',out/'公開部署HTTP查驗.json');(out/'README.md').write_text(re.sub(r'\]\(([^)]+)\)',lambda m:']('+m[1]+')' if m[1].startswith(('http:','https:','#','mailto:')) else '](https://github.com/Amemiyaminto/heartsea-mindseabeast/blob/main/'+m[1]+')',(root/'README.md').read_text()));shutil.copy2(root/'docs/FAQ.md',out/'FAQ.md');shutil.copy2(fontroot/'OFL.txt',out/'PDF字型授權_OFL.txt')
(out/'使用說明.txt').write_text('先開啟專案說明書 PDF 閱讀；用 Word 填妥姓名／學號／課程後自行匯出最終繳交 PDF。\n網站已公開，GitHub 仍私人；依部署流程完成教師原始碼讀取與真人瀏覽器驗收，再勾上傳檢查表。\n此資料包沒有真實會員資料、私密金鑰或示範截圖；實機截圖與短錄影由你實際驗收後補上。\nPDF 已嵌入繁體中文字型，Word 使用常見繁體中文字型並可自行調整。\n')
print(json.dumps({'files':[p.name for p in out.iterdir()],'output':str(out)},ensure_ascii=False))

# Include only the explicit deliverables, never environment files, source credentials or user data.
allow=[out/(name+suffix) for _,name in files for suffix in ['.pdf','.md']]
allow += [out/name for name in ['心海獸_專案說明書_可編輯.docx','心海獸_部署流程_可編輯.docx','系統拓撲圖.png','系統拓撲圖.mmd','README.md','FAQ.md','驗證範圍與待辦.md','公開部署HTTP查驗.json','目前部署查核.json','PDF字型授權_OFL.txt','使用說明.txt']]
archive=out.parent/'Heartsea_Final_Report.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for path in allow:z.write(path,path.name)
print(json.dumps({'archive':str(archive),'fileCount':len(allow)},ensure_ascii=False))
