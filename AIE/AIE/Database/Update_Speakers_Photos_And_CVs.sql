-- ============================================================================
-- SAIRH 2027 - Official Normalized Database Setup: Speakers & Sessions
-- Database: SAIRH
-- noinspection SqlResolve
-- noinspection SqlInsertValues
-- Structure:
--   1. [dbo].[Speakers] - Speaker profile information only
--   2. [dbo].[Sessions] - Scientific sessions with Foreign Key (SpeakerID),
--                         title, room, track, day, time, and speaker role.
--   3. [dbo].[vw_SummitSpeakers] - Comprehensive VIEW joining Speakers & Sessions
-- ============================================================================

USE [SAIRH];
GO

-- 1. Drop existing views and tables if they exist (Clean Start)
IF OBJECT_ID(N'[dbo].[vw_SummitSpeakers]', N'V') IS NOT NULL DROP VIEW [dbo].[vw_SummitSpeakers];
IF OBJECT_ID(N'[dbo].[Judges]', N'V') IS NOT NULL DROP VIEW [dbo].[Judges];
GO

-- Drop any foreign key constraints pointing to Speakers
DECLARE @sqlFK NVARCHAR(MAX) = N'';
SELECT @sqlFK += N'ALTER TABLE ' + QUOTENAME(s.name) + N'.' + QUOTENAME(t.name) 
               + N' DROP CONSTRAINT ' + QUOTENAME(f.name) + N';' + CHAR(13)
FROM sys.foreign_keys f
INNER JOIN sys.tables t ON f.parent_object_id = t.object_id
INNER JOIN sys.schemas s ON t.schema_id = s.schema_id
WHERE f.referenced_object_id = OBJECT_ID(N'[dbo].[Speakers]');
IF @sqlFK <> N'' EXEC sp_executesql @sqlFK;
GO

IF OBJECT_ID(N'[dbo].[Sessions]', N'U') IS NOT NULL DROP TABLE [dbo].[Sessions];
IF OBJECT_ID(N'[dbo].[Speakers]', N'U') IS NOT NULL DROP TABLE [dbo].[Speakers];
GO

-- 2. Create [dbo].[Speakers] Table (Profile data only)
CREATE TABLE [dbo].[Speakers] (
    [SpeakerID]         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [FullNameEn]        NVARCHAR(150) NOT NULL,
    [FullNameAr]        NVARCHAR(150) NOT NULL,
    [JobTitleEn]        NVARCHAR(250) NULL,
    [JobTitleAr]        NVARCHAR(250) NULL,
    [OrganizationEn]    NVARCHAR(250) NULL,
    [OrganizationAr]    NVARCHAR(250) NULL,
    [Sector]            NVARCHAR(50) NOT NULL DEFAULT 'clinical',
    [SectorNameEn]      NVARCHAR(100) NULL,
    [SectorNameAr]      NVARCHAR(100) NULL,
    [Region]            NVARCHAR(50) NOT NULL DEFAULT 'national',
    [RegionNameEn]      NVARCHAR(100) NULL,
    [RegionNameAr]      NVARCHAR(100) NULL,
    [ImagePath]         NVARCHAR(500) NOT NULL DEFAULT '/Content/images/speakers/Speaker-Photo.png',
    [CvPdfPath]         NVARCHAR(500) NULL,
    [Flag]              NVARCHAR(20) NULL DEFAULT N'🇸🇦',
    [Initials]          NVARCHAR(10) NULL,
    [Sorting]           INT NOT NULL DEFAULT 0,
    [IsActive]          BIT NOT NULL DEFAULT 1
);
GO

CREATE INDEX IX_Speakers_Sorting ON [dbo].[Speakers]([Sorting]);
GO

-- 3. Create [dbo].[Sessions] Table (Session metadata with Foreign Key to Speaker)
CREATE TABLE [dbo].[Sessions] (
    [SessionID]         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [SpeakerID]         INT NULL,                               -- Foreign Key to [dbo].[Speakers]
    [TitleEn]           NVARCHAR(500) NOT NULL,                 -- عنوان الجلسة بالإنجليزية
    [TitleAr]           NVARCHAR(500) NOT NULL,                 -- عنوان الجلسة بالعربية
    [Track]             NVARCHAR(50) NOT NULL DEFAULT 'track-a', -- المسار (track-a, track-b, track-c)
    [TrackNameEn]       NVARCHAR(200) NULL,
    [TrackNameAr]       NVARCHAR(200) NULL,
    [RoomEn]            NVARCHAR(100) NOT NULL,                 -- القاعة (Hall 1A, Hall 2B, Hall 3C)
    [RoomAr]            NVARCHAR(100) NOT NULL,                 -- القاعة الأولى، الثانية، الثالثة
    [DayNumber]         INT NOT NULL DEFAULT 1,                 -- اليوم (اليوم الأول، إلخ)
    [StartTime]         VARCHAR(20) NULL DEFAULT '09:00 AM',    -- وقت البدء (مثال: 09:00 AM)
    [EndTime]           VARCHAR(20) NULL DEFAULT '09:40 AM',    -- وقت الانتهاء (مثال: 09:40 AM)
    [StartDateTime]     DATETIME NULL DEFAULT '2027-03-29 09:00:00', -- تاريخ ووقت البدء الفعلي
    [EndDateTime]       DATETIME NULL DEFAULT '2027-03-29 09:40:00', -- تاريخ ووقت الانتهاء الفعلي
    [RoleEn]            NVARCHAR(100) NOT NULL DEFAULT 'Speaker',-- الدور (Keynote Speaker, Speaker, ...)
    [RoleAr]            NVARCHAR(100) NOT NULL DEFAULT N'متحدث',  -- الدور بالعربية (متحدث رئيسي، متحدث، ...)
    [DescriptionEn]     NVARCHAR(MAX) NULL,
    [DescriptionAr]     NVARCHAR(MAX) NULL,
    [Sorting]           INT NOT NULL DEFAULT 0,
    [IsActive]          BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_Sessions_Speakers FOREIGN KEY ([SpeakerID])
        REFERENCES [dbo].[Speakers]([SpeakerID])
        ON DELETE SET NULL
        ON UPDATE CASCADE
);
GO

CREATE INDEX IX_Sessions_SpeakerID ON [dbo].[Sessions]([SpeakerID]);
CREATE INDEX IX_Sessions_Track ON [dbo].[Sessions]([Track]);
CREATE INDEX IX_Sessions_DayNumber ON [dbo].[Sessions]([DayNumber]);
GO

-- 4. Create [dbo].[vw_SummitSpeakers] VIEW joining Speakers with Sessions
CREATE VIEW [dbo].[vw_SummitSpeakers] AS
SELECT
    s.[SpeakerID],
    s.[FullNameEn],
    s.[FullNameAr],
    s.[JobTitleEn],
    s.[JobTitleAr],
    s.[OrganizationEn],
    s.[OrganizationAr],
    s.[ImagePath],
    s.[CvPdfPath],
    s.[Sector],
    s.[SectorNameEn],
    s.[SectorNameAr],
    s.[Region],
    s.[RegionNameEn],
    s.[RegionNameAr],
    s.[Flag],
    s.[Initials],
    s.[Sorting],
    s.[IsActive],
    sess.[SessionID],
    sess.[TitleEn] AS [LectureTitleEn],
    sess.[TitleAr] AS [LectureTitleAr],
    sess.[Track],
    sess.[TrackNameEn],
    sess.[TrackNameAr],
    sess.[RoomEn],
    sess.[RoomAr],
    sess.[DayNumber],
    sess.[StartTime],
    sess.[EndTime],
    sess.[StartDateTime],
    sess.[EndDateTime],
    sess.[RoleEn] AS [SessionRoleEn],
    sess.[RoleAr] AS [SessionRoleAr]
FROM [dbo].[Speakers] s
LEFT JOIN [dbo].[Sessions] sess ON s.[SpeakerID] = sess.[SpeakerID]
WHERE s.[IsActive] = 1;
GO

-- 5. Insert Speakers Data (Profiles Only)
-- Generated by tools/apply-program-draft.mjs from Content/data/program-draft-2.json: edit that file, not these rows.
SET IDENTITY_INSERT [dbo].[Speakers] ON;
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (2, N'Dr. Eman Alshehri', N'د. إيمان الشهري', N'Assistant Professor, Computer Department', N'أستاذ مساعد، قسم الحاسب الآلي', N'Imam Abdulrahman Bin Faisal University', N'جامعة الإمام عبدالرحمن بن فيصل', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Eman-Alshehri-CV.pdf', N'🇸🇦', N'EA', 1, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (5, N'Dr. Mostafa Youldash', N'د. مصطفى يلدش', N'Assistant Professor, Department Chairperson (Computer Engineering)', N'أستاذ مساعد، رئيس قسم هندسة الحاسب الآلي', N'Imam Abdulrahman Bin Faisal University, Dammam', N'جامعة الإمام عبدالرحمن بن فيصل - الدمام', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Mustafa-Yoldash-CV.pdf', N'🇸🇦', N'MY', 2, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (31, N'Dr. Ibrahim Khormi', N'د. إبراهيم خرمي', NULL, NULL, NULL, NULL, N'clinical', NULL, NULL, N'national', NULL, NULL, N'/Content/images/speakers/Speaker-Photo.png', NULL, NULL, N'IK', 3, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (4, N'Dr. Aseel Aldawood', N'د. أسيل الداوود', N'KSA Leader, EMEA AI Center of Excellence', N'قائد المملكة لمركز التميز للذكاء الاصطناعي في أوروبا والشرق الأوسط وأفريقيا', N'EMEA AI Center of Excellence', N'مركز التميز للذكاء الاصطناعي (EMEA)', N'industry', N'Industry & AI Leadership', N'قطاع التقنية والذكاء الاصطناعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Aseel-Addawood-CV.pdf', N'🇸🇦', N'AA', 4, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (16, N'Dr. Abdulaziz Almulhim', N'د. عبدالعزيز الملحم', N'Vascular and Interventional Radiology Consultant', N'استشاري الأشعة التداخلية والقسطرة الوعائية', N'Eastern Province – Alahsa Health Cluster', N'تجمع الأحساء الصحي – المنطقة الشرقية', N'clinical', N'Hospitals & Healthcare', N'رعاية صحية ومستشفيات', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Abdulaziz-Almulhim-Photo.png', N'/Content/docs/speakers/Abdulaziz-AlMulhim-CV.pdf', N'🇸🇦', N'AA', 5, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (10, N'Moath Ameer', N'معاذ أمير', N'Medical Student', N'طالب بكلية الطب', N'Imam Abdulrahman Bin Faisal University', N'جامعة الإمام عبدالرحمن بن فيصل - كلية الطب', N'academic', N'Student Innovation', N'ابتكار طلابي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', NULL, N'🇸🇦', N'MA', 6, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (33, N'Dr. Abdullah Aljughaiman', N'د. عبدالله الجغيمان', NULL, NULL, NULL, NULL, N'clinical', NULL, NULL, N'national', NULL, NULL, N'/Content/images/speakers/Speaker-Photo.png', NULL, NULL, N'AA', 7, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (26, N'Dr. Ali Alhailiy', N'د. علي الهيلي', N'Head of Radiology and Medical Imaging Department', N'رئيس قسم الأشعة والتصوير الطبي', N'Prince Sattam Bin AbdulAziz University', N'جامعة الأمير سطام بن عبدالعزيز', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Ali-Alhaili-Photo.jpg', N'/Content/docs/speakers/Ali-Alhailiy-CV.pdf', N'🇸🇦', N'AA', 8, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (13, N'Dr. Mohammed Asiri', N'د. محمد عسيري', N'Assistant Professor', N'أستاذ مساعد', N'Taif University', N'جامعة الطائف', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Mohammed-Asiri-Photo.jpeg', N'/Content/docs/speakers/Mohammed-Asiri-CV.pdf', N'🇸🇦', N'MA', 9, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (28, N'Prof. Mark McEntee', N'بروفيسور مارك ماكنتي', N'Vice Head of Learning and Teaching, UCC College of Medicine and Health', N'نائب رئيس التعليم والتعلم، كلية الطب والصحة بجامعة كورك', N'University College Cork, Ireland', N'كلية جامعة كورك - أيرلندا', N'international', N'International Faculty', N'هيئة تدريس دولية', N'international', N'Ireland', N'أيرلندا', N'/Content/images/speakers/Mark-McEntee-Photo.jpeg', N'/Content/docs/speakers/Mark-McEntee-CV.pdf', N'🇮🇪', N'MM', 10, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (30, N'Dr. Andrew England', N'د. أندرو إنغلاند', N'Senior Lecturer in Medical Imaging / Radiation Therapy', N'محاضر أول في التصوير الطبي والعلاج الإشعاعي', N'University College Cork, Ireland', N'كلية جامعة كورك - أيرلندا', N'international', N'International Faculty', N'هيئة تدريس دولية', N'international', N'Ireland', N'أيرلندا', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Andrew-England-CV.pdf', N'🇮🇪', N'AE', 11, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (25, N'Dr. Rasha Alafaleg', N'د. رشا العفالق', N'Assistant Professor of Dental Education and Basic Oral Medical Science', N'أستاذ مساعد في تعليم طب الأسنان والعلوم الطبية الأساسية للفم', N'University of Qassim', N'جامعة القصيم', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Rasha-Alafaleg-Photo.jpeg', N'/Content/docs/speakers/Rasha-Alafaleg-CV.pdf', N'🇸🇦', N'RA', 12, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (3, N'Ms. Fadwa AlBawardi, MSc', N'أ. فدوى البواردي', N'Founder and CEO', N'المؤسس والرئيس التنفيذي', N'FSAB Consulting', N'إف إس إيه بي للاستشارات', N'industry', N'Industry & Consulting', N'استشارات وتقنية', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Fadwa-AlBawardi-Photo.jpg', N'/Content/docs/speakers/Fadwa-AlBawardi-CV.pdf', N'🇸🇦', N'FB', 13, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (34, N'Dr. Qurain Alqurain', N'د. قرين القرين', N'Associate Professor of Magnetic Resonance Imaging', N'أستاذ مشارك في أشعة الرنين المغناطيسي', N'University of Hail', N'جامعة حائل', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', NULL, NULL, N'/Content/images/speakers/Qurain-Alqurain-Photo.png', N'/Content/docs/speakers/Qurain-Alqurain-CV.pdf', NULL, N'QA', 14, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (11, N'Dr. Amna Kashgari', N'د. آمنة كاشقري', N'Head of Radiology AI Transformation, Medical Imaging Department', N'رئيسة التحول الرقمي للذكاء الاصطناعي في الأشعة، قسم التصوير الطبي', N'King Abdulaziz Medical City (MNGHA)', N'مدينة الملك عبدالعزيز الطبية - الحرس الوطني', N'clinical', N'Hospitals & Healthcare', N'رعاية صحية ومستشفيات', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Amna-Kashgari-Photo.jpg', N'/Content/docs/speakers/Amna-Kashgari-CV.pdf', N'🇸🇦', N'AK', 15, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (15, N'Dr. Abdulkarem Alqahtani', N'د. عبدالكريم القحطاني', N'Lecturer in Medical Ultrasound', N'محاضر في الموجات فوق الصوتية الطبية', N'Taibah University', N'جامعة طيبة', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Abdulkareem-Alqahtani-Photo.jpeg', N'/Content/docs/speakers/Abdulkareem-Alqahtani-CV.pdf', N'🇸🇦', N'AA', 16, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (35, N'Dr. Hussain Alarfaj', N'د. حسين العرفج', N'Neuroradiology and Head & Neck Imaging Consultant', N'استشاري الأشعة العصبية وأشعة الرأس والعنق', N'King Fahad Specialist Hospital - Dammam', N'مستشفى الملك فهد التخصصي - الدمام', N'clinical', N'Hospitals & Healthcare', N'رعاية صحية ومستشفيات', N'national', NULL, NULL, N'/Content/images/speakers/Hussain-Alarfaj-Photo.jpg', N'/Content/docs/speakers/Hussain-Alarfaj-CV.pdf', NULL, N'HA', 17, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (22, N'Dr. Mohammede Alsaadi', N'د. محمد السعدي', N'Associate Professor in Radiology and Medical Imaging', N'أستاذ مشارك في الأشعة والتصوير الطبي', N'Prince Sattam bin Abdulaziz University', N'جامعة الأمير سطام بن عبدالعزيز', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Mohammed-Saadi-Photo.jpeg', N'/Content/docs/speakers/Mohammed-Saadi-CV.pdf', N'🇸🇦', N'MA', 18, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (24, N'Dr. Amal Alsalamah', N'د. أمل السلامة', N'Head of Radiological Sciences Program', N'رئيسة برنامج العلوم الإشعاعية', N'Batterjee Medical College', N'كلية بترجي الطبية', N'academic', N'Academic & Innovation', N'أكاديمي وابتكار', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Amal-Alsalamah-Photo.jpeg', N'/Content/docs/speakers/Amal-Alsalamah-CV.pdf', N'🇸🇦', N'AA', 19, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (36, N'Dr. Maram Algarni', N'د. مرام القرني', NULL, NULL, NULL, NULL, N'clinical', NULL, NULL, N'national', NULL, NULL, N'/Content/images/speakers/Speaker-Photo.png', NULL, NULL, N'MA', 20, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (23, N'Dr. Oun Al-iedani', N'د. عون العيداني', N'Postdoctoral Researcher, MS Fellow, School of Biomedical Sciences and Pharmacy', N'باحث ما بعد الدكتوراه وزميل التصلب المتعدد، كلية العلوم الطبية الحيوية والصيدلة', N'University of Newcastle, Australia', N'جامعة نيوكاسل - أستراليا', N'international', N'International Research', N'أبحاث دولية', N'international', N'Australia', N'أستراليا', N'/Content/images/speakers/Oun-Aliedani-Photo.jpg', N'/Content/docs/speakers/Oun-Aliedani-CV.pdf', N'🇦🇺', N'OA', 21, 1);
SET IDENTITY_INSERT [dbo].[Speakers] OFF;
GO
-- 6. Insert Sessions Data (Linked via SpeakerID Foreign Key)
SET IDENTITY_INSERT [dbo].[Sessions] ON;
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (2, 2, N'Artificial Intelligence in Medical Imaging: From Data-Driven Insights to Clinical Impact', N'الذكاء الاصطناعي في التصوير الطبي: من الرؤى المعتمدة على البيانات إلى التأثير السريري', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'09:00 AM', N'09:30 AM', '2027-03-28 09:00:00', '2027-03-28 09:30:00', N'Speaker', N'متحدث', 1, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (5, 5, N'Transforming Radiology with AI and Agentic AI', N'تحول طب الأشعة بالذكاء الاصطناعي والذكاء الاصطناعي الوكيل', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'09:30 AM', N'10:00 AM', '2027-03-28 09:30:00', '2027-03-28 10:00:00', N'Speaker', N'متحدث', 2, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (31, 31, N'Artificial Intelligence in Radiology: From Image Acquisition to Clinical Decision-Making', N'الذكاء الاصطناعي في الأشعة: من اكتساب الصور إلى اتخاذ القرار السريري', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'10:00 AM', N'10:30 AM', '2027-03-28 10:00:00', '2027-03-28 10:30:00', N'Speaker', N'متحدث', 3, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (4, 4, N'From AI Pilots to Clinical Impact', N'من المشاريع التجريبية للذكاء الاصطناعي إلى الأثر السريري الملموس', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'11:00 AM', N'11:30 AM', '2027-03-28 11:00:00', '2027-03-28 11:30:00', N'Speaker', N'متحدث', 4, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (16, 16, N'The Smart Angio Suite with AI for Interventional Radiologists', N'جناح القسطرة الذكي المدعوم بالذكاء الاصطناعي للأشعة التداخلية', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'09:00 AM', N'09:30 AM', '2027-03-28 09:00:00', '2027-03-28 09:30:00', N'Speaker', N'متحدث', 5, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (10, 10, N'Beyond Diagnosis: How AI Is Reaching Into Interventional Radiology', N'ما بعد التشخيص: كيف يصل الذكاء الاصطناعي إلى الأشعة التداخلية', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'09:30 AM', N'10:00 AM', '2027-03-28 09:30:00', '2027-03-28 10:00:00', N'Speaker', N'متحدث', 6, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (33, 33, N'AI in the NICU: Linking Neonatal Imaging to Clinical Decision-Making', N'الذكاء الاصطناعي في وحدة العناية المركزة لحديثي الولادة: ربط تصوير حديثي الولادة بالقرار السريري', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'10:00 AM', N'10:30 AM', '2027-03-28 10:00:00', '2027-03-28 10:30:00', N'Speaker', N'متحدث', 7, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (26, 26, N'Functional and Radiomic Biomarkers in Virtual Colonoscopy', N'المؤشرات الحيوية الوظيفية والراديومية في تنظير القولون الافتراضي', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'11:00 AM', N'11:30 AM', '2027-03-28 11:00:00', '2027-03-28 11:30:00', N'Speaker', N'متحدث', 8, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (13, 13, N'Advanced Ultrasound Applications in Bone Health Assessment', N'تطبيقات الموجات فوق الصوتية المتقدمة في تقييم صحة العظام', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'11:30 AM', N'12:00 PM', '2027-03-28 11:30:00', '2027-03-28 12:00:00', N'Speaker', N'متحدث', 9, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (28, 28, N'AI and the Future Challenges for Medical Imaging Education', N'الذكاء الاصطناعي والتحديات المستقبلية لتعليم التصوير الطبي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 1, N'09:00 AM', N'09:30 AM', '2027-03-28 09:00:00', '2027-03-28 09:30:00', N'Speaker', N'متحدث', 10, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (30, 30, N'Grant Writing, Publishing & Research Innovation', N'كتابة المنح والنشر والابتكار البحثي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 1, N'09:30 AM', N'10:00 AM', '2027-03-28 09:30:00', '2027-03-28 10:00:00', N'Speaker', N'متحدث', 11, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (25, 25, N'The Role of AI in Dental Imaging in Education', N'دور الذكاء الاصطناعي في تصوير الأسنان التعليمي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 1, N'10:00 AM', N'10:30 AM', '2027-03-28 10:00:00', '2027-03-28 10:30:00', N'Speaker', N'متحدث', 12, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (3, 3, N'AI vs. The Human Eye: Spotting Hidden Fractures', N'الذكاء الاصطناعي في مواجهة العين البشرية: اكتشاف الكسور الخفية', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 2, N'11:15 AM', N'11:45 AM', '2027-03-29 11:15:00', '2027-03-29 11:45:00', N'Speaker', N'متحدث', 13, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (34, 34, N'Artificial Intelligence in MRI: Clinical Application and Emerging Trends', N'الذكاء الاصطناعي في التصوير بالرنين المغناطيسي: التطبيقات السريرية والاتجاهات الناشئة', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 2, N'11:45 AM', N'12:15 PM', '2027-03-29 11:45:00', '2027-03-29 12:15:00', N'Speaker', N'متحدث', 14, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (11, 11, N'Radiology AI Adaptations: From Dependency to Empowerment', N'تبني الذكاء الاصطناعي في الأشعة: من التبعية إلى التمكين', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 2, N'12:15 PM', N'12:45 PM', '2027-03-29 12:15:00', '2027-03-29 12:45:00', N'Speaker', N'متحدث', 15, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (15, 15, N'The Future of AI-Driven Ultrasound', N'مستقبل الموجات فوق الصوتية المدعومة بالذكاء الاصطناعي', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 2, N'11:15 AM', N'11:45 AM', '2027-03-29 11:15:00', '2027-03-29 11:45:00', N'Speaker', N'متحدث', 16, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (35, 35, N'Artificial Intelligence in Neuroradiology', N'الذكاء الاصطناعي في الأشعة العصبية', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 2, N'11:45 AM', N'12:15 PM', '2027-03-29 11:45:00', '2027-03-29 12:15:00', N'Speaker', N'متحدث', 17, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (22, 22, N'Updates in Emergency Ultrasound', N'مستجدات الموجات فوق الصوتية في حالات الطوارئ', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 2, N'12:15 PM', N'12:45 PM', '2027-03-29 12:15:00', '2027-03-29 12:45:00', N'Speaker', N'متحدث', 18, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (24, 24, N'Evaluation of the Face Validity of a Smart MRI Simulator', N'تقييم الصدق الظاهري لمحاكي الرنين المغناطيسي الذكي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 2, N'11:15 AM', N'11:45 AM', '2027-03-29 11:15:00', '2027-03-29 11:45:00', N'Speaker', N'متحدث', 19, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (36, 36, N'Title to be announced', N'سيُعلن عنوان المحاضرة لاحقًا', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 2, N'11:45 AM', N'12:15 PM', '2027-03-29 11:45:00', '2027-03-29 12:15:00', N'Speaker', N'متحدث', 20, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (23, 23, N'Multi-Modal MRI Post-Processing for AI-Driven Prediction of Multiple Sclerosis Progression', N'طريقة معالجة الرنين المغناطيسي متعدد الوسائط للتنبؤ بتطور التصلب المتعدد بالذكاء الاصطناعي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 2, N'12:15 PM', N'12:45 PM', '2027-03-29 12:15:00', '2027-03-29 12:45:00', N'Speaker', N'متحدث', 21, 1);
SET IDENTITY_INSERT [dbo].[Sessions] OFF;
GO

-- 7. Verification Queries
SELECT Track, COUNT(*) AS TotalSpeakers FROM [dbo].[vw_SummitSpeakers] GROUP BY Track ORDER BY Track;
SELECT SpeakerID, FullNameEn, LectureTitleEn, RoomEn, StartTime, EndTime, SessionRoleEn FROM [dbo].[vw_SummitSpeakers] ORDER BY SpeakerID;
GO
